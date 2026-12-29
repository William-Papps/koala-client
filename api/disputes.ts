// What happens to an order after it was paid: a refund, a chargeback, fraud. Every step is a line in
// `events` that nobody can change or delete, so a case can be read back years later.
//
//   refund     the shop gave the money back, in good faith
//   dispute    the payer's bank asks for the money back; nothing is decided
//   won        the bank decided for the shop
//   lost       the bank took the money back. That alone doesn't say why: people also do it by mistake
//   fraud      an administrator looked and says that the payment was stolen or a trick
//   clear      an administrator looked and lets the payer buy again. The order stays as it is
//   reinstate  it was a mistake: the order counts again and what it gave comes back
//
// Who pays for it: the one who paid. A present stays with who got it, whatever happens to its payment,
// and nothing is written against them. Only an administrator can take it, for one order that was
// called fraud, with a reason. That is for a recipient who took part.
import type { Database, Row } from "./database.ts";
import { type Ownership, Refused } from "./ownership.ts";

export const EVENTS = ["refund", "dispute", "won", "lost", "fraud", "clear", "reinstate"] as const;
export type Event = (typeof EVENTS)[number];
/** Decisions of a person. A shop's message never makes them, and they need a reason. */
const PERSONS: Event[] = ["fraud", "clear", "reinstate"];

/** From which states each one leads where. A repeated message, or one that comes late, changes nothing. */
const LEADS: Record<Event, { from: string[]; to: string | null }> = {
  refund: { from: ["paid", "duplicate", "disputed"], to: "refunded" },
  dispute: { from: ["paid", "duplicate"], to: "disputed" },
  won: { from: ["disputed"], to: "paid" },
  lost: { from: ["paid", "duplicate", "disputed"], to: "reversed" },
  fraud: { from: ["paid", "duplicate", "disputed", "refunded", "reversed"], to: "reversed" },
  clear: { from: ["refunded", "reversed"], to: null },
  reinstate: { from: ["refunded", "reversed"], to: "paid" },
};

/** `wallet`: shop.ts says it, which gives the Leaves back in the same step. */
type How = { who?: string; note?: string; takePresent?: boolean; wallet?: boolean };

export class Disputes {
  readonly #db: Database;
  readonly #ownership: Ownership;

  constructor(db: Database, ownership: Ownership) {
    this.#db = db;
    this.#ownership = ownership;
  }

  /** Writes `event` down and does what follows from it. False: nothing new. */
  settle(source: string, ref: string, event: Event, { who = source, note = "", takePresent = false, wallet = false }: How = {}): boolean {
    if (!EVENTS.includes(event)) throw new Refused(400, `it is one of: ${EVENTS.join(", ")}`);
    if (PERSONS.includes(event) && (!note.trim() || who === source)) throw new Refused(400, "a person decides that, and says why");
    if (source === "leaves" && !(wallet && event === "refund")) throw new Refused(409, "an order paid with Leaves is only refunded, by its transaction: koala-admin reverse");
    if (takePresent && event !== "fraud") throw new Refused(400, "a present is only taken after fraud");
    return this.#db.whole(() => {
      const order = this.#order(source, ref);
      if (!order) return false;
      const { from, to } = LEADS[event];
      const uuid = String(order.uuid);
      const mine = takePresent && order.giver !== null;
      if (!from.includes(String(order.state))) return false;
      // Said before, unless it now also takes the present.
      if (this.#last(source, ref) === event && !(mine && this.#has(source, ref))) return false;

      let cosmetics: string[] = [];
      if (["refund", "lost", "fraud"].includes(event) && (order.giver === null || mine)) cosmetics = this.#ownership.takeOrder(source, ref);
      if (event === "reinstate") {
        cosmetics = this.#taken(source, ref);
        this.#ownership.giveOrder(uuid, cosmetics, source, ref);
      }
      let state = to ?? String(order.state);
      // An order that gave nothing new goes back to being one.
      if (state === "paid" && !this.#has(source, ref)) state = "duplicate";
      this.#db.run("UPDATE orders SET state = ? WHERE source = ? AND ref = ?", state, source, ref);
      this.#db.run("INSERT INTO events (source, ref, what, at, who, note, cosmetics) VALUES (?, ?, ?, ?, ?, ?, ?)", source, ref, event, Date.now(), who, note, JSON.stringify(cosmetics));
      this.#ownership.note(who, event, String(order.giver ?? order.uuid), ref);
      return true;
    });
  }

  /**
   * Whether `payer` should not buy for now: a dispute is open, or one was lost, or it was fraud, and
   * nobody cleared it. A shop asks before it sells. A good refund never leads here, nor does being
   * given something. What they own and wear is untouched.
   */
  onHold(payer: string): boolean {
    return this.#db.all("SELECT source, ref, state FROM orders WHERE coalesce(giver, uuid) = ? AND state IN ('disputed', 'reversed')", payer).some((o) => o.state === "disputed" || this.#last(String(o.source), String(o.ref)) !== "clear");
  }

  /** What `uuid` paid for, and apart from it what others gave them. */
  orders(uuid: string) {
    return {
      paid: this.#db.all("SELECT * FROM orders WHERE coalesce(giver, uuid) = ? ORDER BY at", uuid),
      received: this.#db.all("SELECT * FROM orders WHERE uuid = ? AND giver IS NOT NULL ORDER BY at", uuid),
    };
  }

  /** All there is to know for a decision about one order. */
  story(source: string, ref: string) {
    const order = this.#order(source, ref);
    if (!order) throw new Refused(404, "there is no such order");
    const payer = String(order.giver ?? order.uuid);
    const paid = this.orders(payer).paid;
    const presents = new Map<string, number>();
    for (const o of paid) if (o.giver !== null) presents.set(String(o.uuid), (presents.get(String(o.uuid)) ?? 0) + 1);
    return {
      order,
      events: this.#events(source, ref),
      stillGives: this.#db.all("SELECT cosmetic FROM reasons WHERE source = ? AND ref = ?", source, ref).map((r) => r.cosmetic),
      payer: { uuid: payer, onHold: this.onHold(payer), orders: paid, presentsTo: Object.fromEntries(presents) },
    };
  }

  #order(source: string, ref: string): Row | undefined {
    return this.#db.all("SELECT * FROM orders WHERE source = ? AND ref = ?", source, ref)[0];
  }

  #events(source: string, ref: string) {
    return this.#db.all("SELECT what, at, who, note, cosmetics FROM events WHERE source = ? AND ref = ? ORDER BY id", source, ref);
  }

  #last(source: string, ref: string) {
    return this.#events(source, ref).at(-1)?.what;
  }

  #has(source: string, ref: string): boolean {
    return this.#db.all("SELECT 1 FROM reasons WHERE source = ? AND ref = ? LIMIT 1", source, ref).length > 0;
  }

  /** What was taken since the order last counted. */
  #taken(source: string, ref: string): string[] {
    let taken: string[] = [];
    for (const e of this.#events(source, ref)) taken = e.what === "reinstate" ? [] : [...taken, ...(JSON.parse(String(e.cosmetics)) as string[])];
    return taken;
  }
}
