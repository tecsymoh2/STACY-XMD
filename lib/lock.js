// A number may only be used by ONE running copy of the bot. Two copies sharing one database
// would otherwise kick each other off WhatsApp forever ("440 conflict").
const TABLE = "stacy_wa_auth";
const STALE_MS = 45000;

const idOf = (prefix, number) => `${prefix}:lock:${number}`;

// true = we hold the lock now (or already did); false = another live copy holds it
async function acquire(pool, prefix, number, owner) {
  const now = Date.now();
  const { rows } = await pool.query(
    `insert into ${TABLE} (id, value) values ($1, $2::jsonb)
     on conflict (id) do update set value = excluded.value
     where (${TABLE}.value->>'owner') = $3 or (${TABLE}.value->>'t')::bigint < $4
     returning id`,
    [idOf(prefix, number), JSON.stringify({ owner, t: now }), owner, now - STALE_MS]
  );
  return rows.length > 0;
}

const release = (pool, prefix, number, owner) =>
  pool.query(`delete from ${TABLE} where id = $1 and value->>'owner' = $2`, [idOf(prefix, number), owner]);

const releaseAll = (pool, prefix, owner) =>
  pool.query(`delete from ${TABLE} where id like $1 and value->>'owner' = $2`, [`${prefix}:lock:%`, owner]);

module.exports = { acquire, release, releaseAll };
