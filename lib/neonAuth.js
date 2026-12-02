const { initAuthCreds, proto, BufferJSON } = require("@whiskeysockets/baileys");
const { Pool } = require("pg");
const vault = require("./crypto");
const alerts = require("./alerts");

const TABLE = "stacy_wa_auth";
const toJson = (v) => vault.wrap(JSON.stringify(v, BufferJSON.replacer));
const fromJson = (v) => JSON.parse(JSON.stringify(vault.unwrap(v)), BufferJSON.reviver);

function createPool(connectionString) {
  const pool = new Pool({ connectionString, ssl: { rejectUnauthorized: false }, max: 4 });
  pool.on("error", (e) => {
    console.error("[neon] pool error:", e.message);
    alerts.alert("db-pool", `Database connection error: ${e.message}`);
  });
  return pool;
}

async function initTable(pool) {
  await pool.query(
    `create table if not exists ${TABLE} (id text primary key, value jsonb not null)`
  );
}

// Numbers of every session whose login is complete
async function listLinked(pool, prefix) {
  const { rows } = await pool.query(
    `select id, value from ${TABLE} where id like $1 and id like '%:creds'`,
    [`${prefix}:%`]
  );
  const tail = ":creds".length;
  const out = [];
  for (const r of rows) {
    try {
      const c = vault.unwrap(r.value);
      if (c.registered === true || c.me?.id) {
        const id = r.id.slice(prefix.length + 1, r.id.length - tail);
        if (/^\d+$/.test(id)) out.push(id);
      }
    } catch (e) {
      console.error(`[neon] cannot read login ${r.id}: ${e.message}`);
      alerts.alert("db-decrypt", `Cannot read a saved login: ${e.message}`);
    }
  }
  return out;
}

// Forget the end-to-end encryption sessions of one number (NOT its login). WhatsApp then sets
// them up again, which fixes "Waiting for this message" and "Bad MAC" errors.
async function clearSignalSessions(pool, prefix, number) {
  const base = `${prefix}:${number}:`;
  const r = await pool.query(
    `delete from ${TABLE} where id like $1 or id like $2`,
    [`${base}session-%`, `${base}sender-key-%`] // sender-key-memory-% is covered by the second pattern
  );
  return r.rowCount || 0;
}

// After setting ENCRYPTION_KEY, encrypt anything that was saved before
async function encryptExisting(pool) {
  if (!vault.enabled()) return 0;
  const { rows } = await pool.query(`select id, value from ${TABLE} where value->>'enc' is null and id not like '%:lock:%'`);
  for (const r of rows) {
    await pool.query(`update ${TABLE} set value = $2::jsonb where id = $1`, [r.id, vault.wrap(JSON.stringify(r.value))]);
  }
  return rows.length;
}

function createBackend(pool, prefix) {
  const k = (name) => `${prefix}:${name}`;

  async function readMany(names) {
    const { rows } = await pool.query(
      `select id, value from ${TABLE} where id = any($1::text[])`,
      [names.map(k)]
    );
    const map = new Map();
    for (const row of rows) map.set(row.id, fromJson(row.value));
    return map;
  }

  async function writeMany(entries) {
    if (!entries.length) return;
    await pool.query(
      `insert into ${TABLE} (id, value)
       select t.i, t.v::jsonb from unnest($1::text[], $2::text[]) as t(i, v)
       on conflict (id) do update set value = excluded.value`,
      [entries.map(([n]) => k(n)), entries.map(([, v]) => toJson(v))]
    );
  }

  async function removeMany(names) {
    if (!names.length) return;
    await pool.query(`delete from ${TABLE} where id = any($1::text[])`, [names.map(k)]);
  }

  async function useAuthState() {
    const saved = await readMany(["creds"]);
    const creds = saved.get(k("creds")) || initAuthCreds();

    return {
      state: {
        creds,
        keys: {
          get: async (type, ids) => {
            const out = {};
            if (!ids.length) return out;
            const map = await readMany(ids.map((id) => `${type}-${id}`));
            for (const id of ids) {
              let v = map.get(k(`${type}-${id}`)) || null;
              if (type === "app-state-sync-key" && v) {
                v = proto.Message.AppStateSyncKeyData.fromObject(v);
              }
              out[id] = v;
            }
            return out;
          },
          set: async (data) => {
            const writes = [];
            const deletes = [];
            for (const category in data) {
              for (const id in data[category]) {
                const value = data[category][id];
                const name = `${category}-${id}`;
                if (value) writes.push([name, value]);
                else deletes.push(name);
              }
            }
            await writeMany(writes);
            await removeMany(deletes);
          },
        },
      },
      saveCreds: () => writeMany([["creds", creds]]),
    };
  }

  // Delete this login (used on logout/unlink)
  async function clear() {
    await pool.query(`delete from ${TABLE} where id like $1`, [`${prefix}:%`]);
  }

  const settings = {
    async load() {
      const m = await readMany(["settings"]);
      return m.get(k("settings")) || null;
    },
    async save(data) {
      await writeMany([["settings", data]]);
    },
  };

  return { useAuthState, clear, settings };
}

module.exports = { createPool, initTable, listLinked, encryptExisting, clearSignalSessions, createBackend };
