/** What the checks found, in SQL. `sql(query, ...values)` returns the rows. */
export const DAYS = 90;
/** One failed check can be the internet in between; two in a row are an outage. */
const FAILS = 2;
const DAY = 86_400_000;
export const dayOf = (time) => new Date(time).toISOString().slice(0, 10);

export function setUp(sql) {
  sql("CREATE TABLE IF NOT EXISTS service (id TEXT PRIMARY KEY, fails INTEGER NOT NULL, since INTEGER, checked INTEGER NOT NULL)");
  sql("CREATE TABLE IF NOT EXISTS day (service TEXT, day TEXT, checks INTEGER NOT NULL, fails INTEGER NOT NULL, PRIMARY KEY (service, day))");
  sql("CREATE TABLE IF NOT EXISTS outage (service TEXT, start INTEGER, end INTEGER, PRIMARY KEY (service, start))");
}

/** `results` is `{ website: true, api: false }`. */
export function record(sql, results, now) {
  for (const [id, ok] of Object.entries(results)) {
    const before = sql("SELECT fails, since FROM service WHERE id = ?", id)[0] ?? { fails: 0, since: null };
    const fails = ok ? 0 : before.fails + 1;
    const since = ok ? null : (before.since ?? now);
    sql("INSERT OR REPLACE INTO service VALUES (?, ?, ?, ?)", id, fails, since, now);
    sql("INSERT INTO day VALUES (?, ?, 1, ?) ON CONFLICT DO UPDATE SET checks = checks + 1, fails = fails + excluded.fails", id, dayOf(now), ok ? 0 : 1);
    if (fails === FAILS) sql("INSERT OR IGNORE INTO outage VALUES (?, ?, NULL)", id, since);
    if (ok && before.fails >= FAILS) sql("UPDATE outage SET end = ? WHERE service = ? AND end IS NULL", now, id);
  }
  sql("DELETE FROM day WHERE day < ?", dayOf(now - DAYS * DAY));
  sql("DELETE FROM outage WHERE end < ?", now - DAYS * DAY);
}

export function read(sql) {
  return {
    services: sql("SELECT id, fails >= ? AS down, checked FROM service", FAILS),
    days: sql("SELECT service, day, checks, fails FROM day"),
    outages: sql("SELECT service, start, end FROM outage ORDER BY start DESC LIMIT 50"),
  };
}
