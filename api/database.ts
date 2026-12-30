// The one file the lasting data is in, for the parts that keep something: ownership.ts, cosmetics.ts,
// wallet.ts, shop.ts, rewards.ts. Who is playing right now is never in it (website/lib/presence.ts
// keeps that in memory).
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const FILE = "koala.db";
/** Whose data it is. It is written into the data itself, so test accounts can't get into the real one. */
export type Environment = "development" | "production";
export const ENVIRONMENTS: Environment[] = ["development", "production"];
/** The most Leaves a wallet holds: far above any use, and far below where numbers stop being exact. */
export const MOST = 1_000_000_000;

/** Form 1: who owns and wears what, and orders. */
const OWNERSHIP = `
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

/** Form 2: Leaves, gifts, rewards and what is for sale. */
const LEAVES = `
  CREATE TABLE about (what TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
  CREATE TRIGGER about_stays BEFORE UPDATE ON about BEGIN SELECT RAISE(ABORT, 'this data stays what it is'); END;

  CREATE TABLE wallets (
    uuid TEXT PRIMARY KEY REFERENCES players,
    balance INTEGER NOT NULL DEFAULT 0 CHECK (balance BETWEEN 0 AND ${MOST})) STRICT;

  CREATE TRIGGER wallets_empty BEFORE INSERT ON wallets WHEN NEW.balance <> 0 BEGIN SELECT RAISE(ABORT, 'only the ledger moves a wallet'); END;

  -- Every change of a wallet, in order. Lines are only ever added, and each says the balance after it.
  -- key: the request's own name, so that the same one twice is one. request: what it asked for.
  -- reverses: the line it undoes; no line can be undone twice.
  CREATE TABLE ledger (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, uuid TEXT NOT NULL REFERENCES wallets,
    delta INTEGER NOT NULL CHECK (delta <> 0), balance INTEGER NOT NULL CHECK (balance BETWEEN 0 AND ${MOST}),
    kind TEXT NOT NULL CHECK (kind IN ('grant', 'deduction', 'purchase', 'gift', 'refund', 'reversal', 'topup')),
    who TEXT NOT NULL, reason TEXT NOT NULL, key TEXT NOT NULL, request TEXT NOT NULL,
    reverses TEXT UNIQUE REFERENCES ledger (id), at INTEGER NOT NULL, UNIQUE (uuid, key),
    CHECK ((kind IN ('refund', 'reversal')) = (reverses IS NOT NULL))) STRICT;
  CREATE INDEX ledger_uuid ON ledger (uuid, seq);
  CREATE TRIGGER ledger_stays BEFORE UPDATE ON ledger BEGIN SELECT RAISE(ABORT, 'history never changes'); END;
  CREATE TRIGGER ledger_last BEFORE DELETE ON ledger BEGIN SELECT RAISE(ABORT, 'history never changes'); END;
  -- A line only fits on the one before it, and it is what moves the wallet.
  CREATE TRIGGER ledger_fits BEFORE INSERT ON ledger
    WHEN NEW.balance <> NEW.delta + (SELECT balance FROM wallets WHERE uuid = NEW.uuid)
    BEGIN SELECT RAISE(ABORT, 'the balance does not add up'); END;
  CREATE TRIGGER ledger_moves AFTER INSERT ON ledger
    BEGIN UPDATE wallets SET balance = NEW.balance WHERE uuid = NEW.uuid; END;
  CREATE TRIGGER wallets_stay BEFORE UPDATE ON wallets
    WHEN NEW.uuid <> OLD.uuid OR NEW.balance <> (SELECT balance FROM ledger WHERE uuid = OLD.uuid ORDER BY seq DESC LIMIT 1)
    BEGIN SELECT RAISE(ABORT, 'only the ledger moves a wallet'); END;

  -- What an administrator put up for sale or took down. A product that isn't here isn't for sale.
  CREATE TABLE offers (
    product TEXT PRIMARY KEY, open INTEGER NOT NULL CHECK (open IN (0, 1)), at INTEGER NOT NULL, who TEXT NOT NULL, reason TEXT NOT NULL) STRICT;

  -- Who may have a reward, and whether they took it. outcome: 'delivered', or 'owned' when they had it already.
  CREATE TABLE rewards (
    reward TEXT NOT NULL, uuid TEXT NOT NULL REFERENCES players, eligible INTEGER NOT NULL CHECK (eligible IN (0, 1)),
    at INTEGER NOT NULL, who TEXT NOT NULL, reason TEXT NOT NULL, claimed INTEGER,
    outcome TEXT CHECK (outcome IN ('delivered', 'owned')), PRIMARY KEY (reward, uuid),
    CHECK ((claimed IS NULL) = (outcome IS NULL))) STRICT;

  -- What a player should hear of once. what: a product somebody gave them, or a cosmetic Koala Client did.
  CREATE TABLE notices (
    id INTEGER PRIMARY KEY, uuid TEXT NOT NULL REFERENCES players, kind TEXT NOT NULL CHECK (kind IN ('gift', 'grant')),
    what TEXT NOT NULL, giver TEXT, at INTEGER NOT NULL, seen INTEGER) STRICT;
  CREATE INDEX notices_uuid ON notices (uuid, seen);

  -- What administrators did is history too.
  CREATE TRIGGER log_stays BEFORE UPDATE ON log BEGIN SELECT RAISE(ABORT, 'history never changes'); END;
  CREATE TRIGGER log_last BEFORE DELETE ON log BEGIN SELECT RAISE(ABORT, 'history never changes'); END;
`;

/** Form 3: which Discord account a reward went out for, and the word the claim codes are made with. */
const CLAIMS = `
  -- One line for each reward an administrator handed out for a Discord ticket. A mistake is marked as undone,
  -- never deleted; of the others there is one at most for each Discord account and each Minecraft account.
  CREATE TABLE claims (
    id INTEGER PRIMARY KEY, reward TEXT NOT NULL, uuid TEXT NOT NULL REFERENCES players,
    discord TEXT NOT NULL CHECK (length(discord) BETWEEN 17 AND 20 AND discord NOT GLOB '*[^0-9]*'),
    ticket TEXT NOT NULL, at INTEGER NOT NULL, who TEXT NOT NULL,
    undone INTEGER, undone_who TEXT, undone_reason TEXT,
    CHECK ((undone IS NULL) = (undone_who IS NULL) AND (undone IS NULL) = (undone_reason IS NULL))) STRICT;
  CREATE UNIQUE INDEX claims_discord ON claims (reward, discord) WHERE undone IS NULL;
  CREATE UNIQUE INDEX claims_uuid ON claims (reward, uuid) WHERE undone IS NULL;
  CREATE TRIGGER claims_stay BEFORE UPDATE ON claims
    WHEN OLD.undone IS NOT NULL OR NEW.id <> OLD.id OR NEW.reward <> OLD.reward OR NEW.uuid <> OLD.uuid OR NEW.discord <> OLD.discord
      OR NEW.ticket <> OLD.ticket OR NEW.at <> OLD.at OR NEW.who <> OLD.who
    BEGIN SELECT RAISE(ABORT, 'history never changes'); END;
  CREATE TRIGGER claims_last BEFORE DELETE ON claims BEGIN SELECT RAISE(ABORT, 'history never changes'); END;
  INSERT INTO about VALUES ('claim secret', lower(hex(randomblob(32))));
`;

/** Each step brings the data from the form before to its own. Only ever add one. */
const STEPS = [OWNERSHIP, LEAVES, CLAIMS];
/** The form of the tables. */
export const FORM = STEPS.length;

export type Row = Record<string, string | number | null>;
type Value = string | number | null;

export class Database {
  readonly #db: DatabaseSync;
  #inside = false;

  /**
   * `folder`: where the data is kept; null keeps it in memory (tests). `environment`: whose data the
   * caller expects. New data is marked with it; data with another mark isn't opened.
   */
  constructor(folder: string | null, environment?: Environment) {
    if (folder) mkdirSync(folder, { recursive: true });
    this.#db = new DatabaseSync(folder ? join(folder, FILE) : ":memory:");
    try {
      this.#db.exec("PRAGMA busy_timeout = 3000; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON;");
      const old = this.#form();
      if (old > 0 && old < FORM && folder) {
        // As it was, for a way back: a program of the form before can't read what comes now.
        const kept = join(folder, `before-form-${FORM}.db`);
        if (!existsSync(kept)) this.#db.prepare("VACUUM INTO ?").run(kept);
      }
      this.whole(() => {
        const form = this.#form();
        // Also stops a program that was rolled back from writing into newer data.
        if (form > FORM) throw new Error(`the data has form ${form}, this program knows ${FORM}`);
        if (!form && this.all("SELECT 1 FROM sqlite_schema LIMIT 1").length) throw new Error("the data is from a trial version: delete it");
        for (const step of STEPS.slice(form)) this.#db.exec(step);
        if (form < FORM) this.#db.exec(`PRAGMA user_version = ${FORM};`);
        if (!environment) return;
        const mark = this.environment;
        if (mark && mark !== environment) throw new Error(`this is the ${mark} data, not ${environment}`);
        if (!mark) this.run("INSERT INTO about VALUES ('environment', ?)", environment);
      });
    } catch (error) {
      this.#db.close();
      throw error;
    }
  }

  #form(): number {
    return Number(this.all("PRAGMA user_version")[0].user_version);
  }

  /** Whose data it says it is; null before anybody said. */
  get environment(): Environment | null {
    return (this.all("SELECT value FROM about WHERE what = 'environment'")[0]?.value as Environment) ?? null;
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
