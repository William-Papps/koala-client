// Copies of the lasting data (database.ts), and putting one back. A copy counts only once it was
// opened and read from end to end.
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, statfsSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { FILE, FORM } from "./database.ts";

/** Days kept beside the data. The long history is on another machine (vault/). */
const KEPT = 7;
/** What a copy must leave free: a full disk would stop the service itself from writing. */
const SPARE = 500_000_000;
const freeOn = (folder: string) => {
  const s = statfsSync(folder);
  return s.bavail * s.bsize;
};
const COPY = /^koala-\d{4}-\d\d-\d\d\.db$/;

/** Reads all of `file` and says what is in it. Throws when anything is wrong with it. */
export function check(file: string) {
  if (!existsSync(file)) throw new Error("there is no such copy");
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const one = (sql: string) => Object.values(db.prepare(sql).get() ?? {})[0];
    if (one("PRAGMA integrity_check") !== "ok") throw new Error("the copy is damaged");
    if (db.prepare("PRAGMA foreign_key_check").all().length) throw new Error("the copy contradicts itself");
    // An older one is brought along when the service opens it.
    const form = Number(one("PRAGMA user_version"));
    if (form < 1 || form > FORM) throw new Error("the copy has another form than this program's");
    const count = (table: string) => Number(one(`SELECT count(*) FROM ${table}`));
    return { players: count("players"), owned: count("owned"), orders: count("orders") };
  } finally {
    db.close();
  }
}

/** The checked copies in `folder`, oldest first. */
export const copies = (folder: string): string[] =>
  existsSync(join(folder, "backup")) ? readdirSync(join(folder, "backup")).filter((f) => COPY.test(f)).sort().map((f) => join(folder, "backup", f)) : [];

/** A whole copy, also while the service runs: one for each day, the last week's. */
export function backUp(folder: string, now = new Date(), free = freeOn): string {
  mkdirSync(join(folder, "backup"), { recursive: true });
  if (free(folder) < statSync(join(folder, FILE)).size + SPARE) throw new Error("too little space for a copy: the earlier ones stay");
  const name = join(folder, "backup", `koala-${now.toISOString().slice(0, 10)}.db`);
  const new_ = `${name}.new`;
  rmSync(new_, { force: true });
  const db = new DatabaseSync(join(folder, FILE), { readOnly: true });
  try {
    db.prepare("VACUUM INTO ?").run(new_);
  } finally {
    db.close();
  }
  check(new_);
  // Until here an earlier copy of the day was untouched.
  renameSync(new_, name);
  for (const old of copies(folder).slice(0, -KEPT)) rmSync(old);
  return name;
}

/** Puts `copy` in the data's place. The service must be stopped. What was there is kept beside it. */
export function restore(copy: string, folder: string, now = new Date()) {
  const live = join(folder, FILE);
  const new_ = `${live}.new`;
  mkdirSync(folder, { recursive: true });
  rmSync(new_, { force: true });
  copyFileSync(copy, new_);
  const found = check(new_);
  const db = new DatabaseSync(new_);
  // Games remember the count of the last change they saw. It must not go back, or they miss what
  // follows: seconds since 1970 are far ahead of any count.
  db.prepare("UPDATE players SET rev = ? + rowid").run(Math.floor(now.getTime() / 1000));
  db.close();
  let before: string | null = null;
  if (existsSync(live)) {
    alone(live);
    before = join(folder, `before-restore-${now.toISOString().replace(/[:.]/g, "-")}.db`);
    for (const end of ["", "-wal", "-shm"]) if (existsSync(live + end)) renameSync(live + end, before + end);
  }
  renameSync(new_, live);
  return { ...found, before };
}

/** Throws when another program has `file` open. Data that is too damaged to say is nobody's. */
function alone(file: string) {
  let db: DatabaseSync | undefined;
  try {
    db = new DatabaseSync(file);
    // Also writes what is still in the -wal file into it. SQLite allows it to a lone user only.
    db.exec("PRAGMA journal_mode = DELETE");
  } catch (error) {
    if (/locked|busy/.test(String(error))) throw new Error("the service still runs: stop it first");
  } finally {
    db?.close();
  }
}
