// Leaves (one Leaf, two Leaves), Koala Client's own currency: how many each account has, and every
// change there ever was. Whole numbers only. They don't expire, and nothing here moves them from one
// account to another or turns them into money.
//
// The history is the truth. A line is only ever added, says the balance after it, and moves the wallet
// itself (the triggers in database.ts), so a wallet can't differ from its history, go below nothing or
// above MOST, whatever a later program tries. `reconcile` proves it again from the outside.
//
// No request of a player adds Leaves. `grant` and `deduct` are the administrator's (koala-admin.ts);
// shop.ts takes what something costs. A payment provider's checked message would call `add` with
// the kind `topup`, its own number as the key, and nothing else here changes for it.
import { randomBytes } from "node:crypto";
import { type Database, MOST, type Row } from "./database.ts";
import { Refused } from "./ownership.ts";

/** Where orders paid with Leaves come from, and their currency. */
export const SOURCE = "leaves";
export const CURRENCY = "LEAVES";
export type Kind = "grant" | "deduction" | "purchase" | "gift" | "refund" | "reversal" | "topup";
/** `key`: the request's own name. The same one again changes nothing. `request`: what it asked for, to tell. */
type Change = { uuid: string; delta: number; kind: Kind; who: string; reason?: string; key?: string; request?: string; reverses?: string };
export type Line = { id: string; uuid: string; delta: number; balance: number; kind: Kind; who: string; reason: string; reverses: string | null; at: number };

const KEY = /^[\w:-]{8,80}$/;
const LINE = "SELECT id, uuid, delta, balance, kind, who, reason, reverses, at FROM ledger";

/** A name no other transaction has. */
export const newId = () => `lt_${randomBytes(12).toString("hex")}`;

export class Wallet {
  readonly #db: Database;

  constructor(db: Database) {
    this.#db = db;
  }

  balance(uuid: string): number {
    return Number(this.#db.all("SELECT balance FROM wallets WHERE uuid = ?", uuid)[0]?.balance ?? 0);
  }

  /** The line that request `key` of `uuid` made. Throws when it was for something else. */
  made(uuid: string, key: string, request: string): Line | null {
    const [line] = this.#db.all("SELECT id, request FROM ledger WHERE uuid = ? AND key = ?", uuid, key);
    if (!line) return null;
    if (line.request !== request) throw new Refused(409, "this request was used for something else", "key_reused");
    return this.line(String(line.id));
  }

  line(id: string): Line {
    const [line] = this.#db.all(`${LINE} WHERE id = ?`, id);
    if (!line) throw new Refused(404, "there is no such transaction");
    return line as unknown as Line;
  }

  /** The newest first. */
  lines(uuid: string, most = 100): Line[] {
    return this.#db.all(`${LINE} WHERE uuid = ? ORDER BY seq DESC LIMIT ?`, uuid, most) as unknown as Line[];
  }

  undoneBy(id: string): string | null {
    return (this.#db.all("SELECT id FROM ledger WHERE reverses = ?", id)[0]?.id as string) ?? null;
  }

  /** The one way a wallet changes. */
  add({ uuid, delta, kind, who, reason = "", key, request = "", reverses }: Change, id = newId()): Line {
    if (!Number.isSafeInteger(delta) || delta === 0 || Math.abs(delta) > MOST) throw new Refused(400, "that is no amount of Leaves");
    if (!who) throw new Refused(400, "nobody did it?");
    if (key !== undefined && !KEY.test(key)) throw new Refused(400, "bad request");
    return this.#db.whole(() => {
      const before = key === undefined ? null : this.made(uuid, key, request);
      if (before) return before;
      this.#db.run("INSERT OR IGNORE INTO players (uuid) VALUES (?)", uuid);
      this.#db.run("INSERT OR IGNORE INTO wallets (uuid) VALUES (?)", uuid);
      const balance = this.balance(uuid) + delta;
      if (balance < 0) throw new Refused(409, "not enough Leaves", "insufficient");
      if (balance > MOST) throw new Refused(409, "a wallet holds no more than that", "full");
      this.#db.run(
        "INSERT INTO ledger (id, uuid, delta, balance, kind, who, reason, key, request, reverses, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        id, uuid, delta, balance, kind, who, reason, key ?? id, request, reverses ?? null, Date.now(),
      );
      return this.line(id);
    });
  }

  /** Undoes a grant or a deduction. An order's is shop.ts's: it also has to look after the cosmetic. */
  reverse(id: string, who: string, reason: string): Line {
    const line = this.line(id);
    if (!["grant", "deduction", "topup"].includes(line.kind)) throw new Refused(409, `a ${line.kind} isn't undone like this`);
    return this.undo(line, "reversal", who, reason);
  }

  undo(line: Line, kind: "refund" | "reversal", who: string, reason: string): Line {
    return this.#db.whole(() => {
      const by = this.undoneBy(line.id);
      if (by) throw new Refused(409, `it was undone already, by ${by}`, "undone");
      return this.add({ uuid: line.uuid, delta: -line.delta, kind, who, reason, reverses: line.id });
    });
  }

  /**
   * Everything that doesn't add up, in words: nothing, as long as all is well. It trusts none of the
   * rules above, only what is written down.
   */
  reconcile(): string[] {
    const wrong: string[] = [];
    const each = (sql: string, say: (row: Row) => string, ...values: string[]) => {
      for (const row of this.#db.all(sql, ...values)) wrong.push(say(row));
    };
    each(
      `SELECT w.uuid, w.balance, coalesce((SELECT sum(delta) FROM ledger l WHERE l.uuid = w.uuid), 0) AS total FROM wallets w WHERE w.balance <> total`,
      (r) => `wallet ${r.uuid} holds ${r.balance}, its history adds up to ${r.total}`,
    );
    each(
      `SELECT id, balance, delta, before FROM (SELECT id, balance, delta, coalesce(lag(balance) OVER (PARTITION BY uuid ORDER BY seq), 0) AS before FROM ledger) WHERE balance <> before + delta`,
      (r) => `transaction ${r.id} says ${r.balance} after ${r.before} and ${r.delta}`,
    );
    each(
      `SELECT l.id FROM ledger l LEFT JOIN orders o ON o.source = ?1 AND o.ref = l.id AND o.currency = ?2 AND o.amount = -l.delta
         AND coalesce(o.giver, o.uuid) = l.uuid AND (o.giver IS NOT NULL) = (l.kind = 'gift')
       WHERE l.kind IN ('purchase', 'gift') AND o.ref IS NULL`,
      (r) => `transaction ${r.id} was paid and has no order like it`, SOURCE, CURRENCY,
    );
    each(
      `SELECT o.ref FROM orders o LEFT JOIN ledger l ON l.id = o.ref AND l.kind IN ('purchase', 'gift') WHERE o.source = ?1 AND l.id IS NULL`,
      (r) => `order ${r.ref} was never paid`, SOURCE,
    );
    each(
      `SELECT o.ref, o.state, r.id FROM orders o LEFT JOIN ledger r ON r.reverses = o.ref WHERE o.source = ?1 AND (o.state = 'refunded') <> (r.id IS NOT NULL)`,
      (r) => `order ${r.ref} is ${r.state}, and its Leaves ${r.id ? "went back" : "didn't go back"}`, SOURCE,
    );
    each(
      `SELECT o.ref FROM orders o WHERE o.source = ?1 AND o.state = 'paid' AND NOT EXISTS (SELECT 1 FROM reasons r WHERE r.source = o.source AND r.ref = o.ref AND r.uuid = o.uuid)`,
      (r) => `order ${r.ref} is paid and gave nothing`, SOURCE,
    );
    each(
      `SELECT l.id FROM ledger l JOIN ledger o ON o.id = l.reverses WHERE l.delta <> -o.delta OR l.uuid <> o.uuid`,
      (r) => `transaction ${r.id} undoes something else than it says`,
    );
    each(
      `SELECT uuid, cosmetic FROM owned o WHERE NOT EXISTS (SELECT 1 FROM reasons r WHERE r.uuid = o.uuid AND r.cosmetic = o.cosmetic)`,
      (r) => `${r.uuid} owns ${r.cosmetic} for no reason`,
    );
    return wrong;
  }
}
