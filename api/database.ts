// The one file the lasting data is in, for the parts that keep something: ownership.ts and
// cosmetics.ts now, a wallet later. Who is playing right now is never in it (website/lib/presence.ts
// keeps that in memory).
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const FILE = "koala.db";
/** The form of the tables. Raise it with a step in `open` that brings older data along. */
export const FORM = 1;

const SCHEMA = `
  CREATE TABLE players (
    uuid TEXT PRIMARY KEY CHECK (length(uuid) = 32 AND uuid NOT GLOB '*[^0-9a-f]*'),
    name TEXT, visible INTEGER NOT NULL DEFAULT 1, rev INTEGER NOT NULL DEFAULT 0) STRICT;
  CREATE INDEX players_rev ON players (rev);

  -- One line for each account and cosmetic: the key makes a second one impossible.
  CREATE TABLE owned (
    uuid TEXT NOT NULL REFERENCES players, cosmetic TEXT NOT NULL, at INTEGER NOT NULL,
    PRIMARY KEY (uuid, cosmetic)) STRICT;
  -- Why it is owned: a grant, an order. Without any reason left it isn't.
  CREATE TABLE reasons (
    uuid TEXT NOT NULL, cosmetic TEXT NOT NULL, source TEXT NOT NULL, ref TEXT NOT NULL, at INTEGER NOT NULL,
    PRIMARY KEY (uuid, cosmetic, source, ref), FOREIGN KEY (uuid, cosmetic) REFERENCES owned) STRICT;
  CREATE INDEX reasons_ref ON reasons (source, ref);
  -- What an account has stays with that account, whatever a later program tries.
  CREATE TRIGGER owned_stays BEFORE UPDATE ON owned BEGIN SELECT RAISE(ABORT, 'ownership never moves'); END;
  CREATE TRIGGER reasons_stay BEFORE UPDATE ON reasons BEGIN SELECT RAISE(ABORT, 'ownership never moves'); END;

  -- Only what is owned can be worn: the last line sees to it.
  CREATE TABLE equipped (
    uuid TEXT NOT NULL, slot TEXT NOT NULL, cosmetic TEXT NOT NULL,
    PRIMARY KEY (uuid, slot), FOREIGN KEY (uuid, cosmetic) REFERENCES owned) STRICT;

  -- uuid: who gets it. giver: who gave it, when it is a present.
  CREATE TABLE orders (
    source TEXT NOT NULL, ref TEXT NOT NULL, uuid TEXT NOT NULL REFERENCES players, giver TEXT, product TEXT NOT NULL,
    amount INTEGER NOT NULL CHECK (amount >= 0), currency TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('paid', 'duplicate', 'refunded', 'disputed', 'reversed')), at INTEGER NOT NULL, PRIMARY KEY (source, ref)) STRICT;
  CREATE INDEX orders_payer ON orders (coalesce(giver, uuid), at);

  -- What happened to an order after it was paid (disputes.ts). Lines are only ever added.
  -- cosmetics: what it took away or gave back, as a JSON list.
  CREATE TABLE events (
    id INTEGER PRIMARY KEY, source TEXT NOT NULL, ref TEXT NOT NULL, what TEXT NOT NULL, at INTEGER NOT NULL,
    who TEXT NOT NULL, note TEXT NOT NULL, cosmetics TEXT NOT NULL, FOREIGN KEY (source, ref) REFERENCES orders) STRICT;
  CREATE INDEX events_order ON events (source, ref, id);
  CREATE TRIGGER events_stay BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT, 'history never changes'); END;
  CREATE TRIGGER events_last BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, 'history never changes'); END;

  CREATE TABLE log (at INTEGER NOT NULL, who TEXT NOT NULL, what TEXT NOT NULL, uuid TEXT NOT NULL, about TEXT NOT NULL) STRICT;
  CREATE INDEX log_uuid ON log (uuid, at);
`;

export type Row = Record<string, string | number | null>;
type Value = string | number | null;

export class Database {
  readonly #db: DatabaseSync;
  #inside = false;

  /** `folder`: where the data is kept; null keeps it in memory (tests). */
  constructor(folder: string | null) {
    if (folder) mkdirSync(folder, { recursive: true });
    this.#db = new DatabaseSync(folder ? join(folder, FILE) : ":memory:");
    try {
      this.#db.exec("PRAGMA busy_timeout = 3000; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON;");
      this.whole(() => {
        const form = Number(this.all("PRAGMA user_version")[0].user_version);
        if (form === FORM) return;
        // Also stops a program that was rolled back from writing into newer data.
        if (form > FORM) throw new Error(`the data has form ${form}, this program knows ${FORM}`);
        if (this.all("SELECT 1 FROM sqlite_schema LIMIT 1").length) throw new Error("the data is from a trial version: delete it");
        this.#db.exec(`${SCHEMA} PRAGMA user_version = ${FORM};`);
      });
    } catch (error) {
      this.#db.close();
      throw error;
    }
  }

  all(sql: string, ...values: Value[]): Row[] {
    return this.#db.prepare(sql).all(...values) as Row[];
  }

  /** How many lines it changed. */
  run(sql: string, ...values: Value[]): number {
    return Number(this.#db.prepare(sql).run(...values).changes);
  }

  /** All of `change` or none of it. One inside another is part of the outer one. */
  whole<T>(change: () => T): T {
    if (this.#inside) return change();
    this.#db.exec("BEGIN IMMEDIATE");
    this.#inside = true;
    try {
      const done = change();
      this.#db.exec("COMMIT");
      return done;
    } catch (error) {
      this.#db.exec("ROLLBACK");
      throw error;
    } finally {
      this.#inside = false;
    }
  }

  close() {
    this.#db.close();
  }
}
