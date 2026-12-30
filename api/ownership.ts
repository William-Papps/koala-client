// Which Minecraft Java account owns which cosmetic. The account is its UUID, as Mojang confirmed it:
// never a name, a device, an internet address or an installation. So a new name, a new computer or a
// new installation changes nothing, and another account is another inventory.
//
// Kept: for a player who owns something, their UUID, name, what they own, and the orders it came
// with. No payment data, internet addresses or e-mails, ever.
//
// Only `grant`, `fulfil`, `revoke` and disputes.ts change it, and no request of a player says to. The
// administrator's command calls them, and shop.ts once Leaves were taken; a payment provider's checked
// message can later. There is no way to move a cosmetic from one account to another.
import type { Content } from "./content.ts";
import type { Database } from "./database.ts";

const UUID = /^[0-9a-f]{32}$/;

/** `source` and `ref` name the order: a shop and its number. `giver`: who pays, when it is a present for `uuid`. */
export type Order = { source: string; ref: string; uuid: string; name?: string; giver?: string; product: string; amount: number; currency: string };
/** `repeated`: this order was here before. `duplicate`: everything in it was owned already, so the payer is owed the price. */
export type Fulfilled = "given" | "repeated" | "duplicate";

/** What is refused, with the status the game reads, and a word for it where the game says more. */
export class Refused extends Error {
  readonly status: number;
  readonly code?: string;
  constructor(status: number, why: string, code?: string) {
    super(why);
    this.status = status;
    this.code = code;
  }
}

export class Ownership {
  readonly #db: Database;
  readonly #content: Content;
  /** Before `uuid` stops owning `cosmetic`: whoever shows it takes it off. */
  onLose = (_uuid: string, _cosmetic: string) => {};
  /** An account goes by another name now. */
  onRename = (_uuid: string) => {};

  constructor(db: Database, content: Content) {
    this.#db = db;
    this.#content = content;
  }

  owns(uuid: string, cosmetic: string): boolean {
    return this.#db.all("SELECT 1 FROM owned WHERE uuid = ? AND cosmetic = ?", uuid, cosmetic).length > 0;
  }

  owned(uuid: string): string[] {
    return this.#db.all("SELECT cosmetic FROM owned WHERE uuid = ? ORDER BY cosmetic", uuid).map((o) => String(o.cosmetic));
  }

  /** What `product` would add for `uuid`. A shop asks this before it takes anything: empty means don't sell. */
  missing(uuid: string, product: string): string[] {
    const cosmetics = this.#content.products.get(product)?.cosmetics;
    if (!cosmetics?.length) throw new Refused(404, "no such product");
    return [...new Set(cosmetics)].filter((id) => !this.owns(uuid, id));
  }

  /** False: they had it as a grant already. `reward`: which one it is, for rewards.ts. */
  grant(uuid: string, cosmetic: string, who = "admin", name?: string, reward?: string): boolean {
    if (!this.#content.cosmetics.has(cosmetic)) throw new Refused(404, "no such cosmetic");
    return this.#db.whole(() => {
      this.known(uuid, name);
      const new_ = this.#give(uuid, cosmetic, reward ? "reward" : "grant", reward ?? "");
      if (new_) this.#log(who, reward ? "reward" : "grant", uuid, cosmetic);
      return new_;
    });
  }

  /** Takes back a grant or a reward. What an order gave stays: that is a refund's. */
  revoke(uuid: string, cosmetic: string, who = "admin"): boolean {
    return this.#db.whole(() => {
      const free = this.reasons(uuid, cosmetic).filter((r) => r.source === "grant" || r.source === "reward");
      const gone = free.filter((r) => this.#take(uuid, cosmetic, String(r.source), String(r.ref))).length > 0;
      if (gone) this.#log(who, "revoke", uuid, cosmetic);
      return gone;
    });
  }

  /** Takes back one reward and nothing else. For rewards.ts. */
  takeReward(uuid: string, cosmetic: string, reward: string): boolean {
    return this.#take(uuid, cosmetic, "reward", reward);
  }

  /** Why `uuid` owns `cosmetic`. */
  reasons(uuid: string, cosmetic: string) {
    return this.#db.all("SELECT source, ref, at FROM reasons WHERE uuid = ? AND cosmetic = ? ORDER BY at", uuid, cosmetic);
  }

  /**
   * An order that was paid: gives `uuid` what its product has. A shop repeats its messages, so the
   * same order again changes nothing. shop.ts calls it and takes the Leaves inside one
   * `Database.whole`, and undoes both unless the answer is "given".
   */
  fulfil(order: Order): Fulfilled {
    const { source, ref, uuid, giver = null, product, amount, currency } = order;
    if (!source || source === "grant" || source === "reward" || !ref || !Number.isSafeInteger(amount) || amount < 0) throw new Refused(400, "bad order");
    if (giver !== null && (!UUID.test(giver) || giver === uuid)) throw new Refused(400, "bad giver");
    return this.#db.whole(() => {
      const [before] = this.#db.all("SELECT uuid, giver, product FROM orders WHERE source = ? AND ref = ?", source, ref);
      if (before) {
        if (before.uuid !== uuid || before.giver !== giver || before.product !== product) throw new Refused(409, "another order has this number");
        return "repeated";
      }
      const cosmetics = this.#content.products.get(product)?.cosmetics;
      const fresh = this.missing(uuid, product).length > 0;
      this.known(uuid, order.name);
      this.#db.run(
        "INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        source, ref, uuid, giver, product, amount, currency, fresh ? "paid" : "duplicate", Date.now(),
      );
      // Also what they had: a refund of the other order then leaves it.
      if (fresh) for (const id of cosmetics ?? []) this.#give(uuid, id, source, ref);
      this.#log(source, !fresh ? "duplicate order" : giver ? "present" : "order", uuid, `${product} ${ref}`);
      return fresh ? "given" : "duplicate";
    });
  }

  /** Takes back what one order gave and nothing else: what another order or a grant gave too stays. For disputes.ts. */
  takeOrder(source: string, ref: string): string[] {
    return this.#db.all("SELECT uuid, cosmetic FROM reasons WHERE source = ? AND ref = ?", source, ref).map(({ uuid, cosmetic }) => {
      this.#take(String(uuid), String(cosmetic), source, ref);
      return String(cosmetic);
    });
  }

  /** The opposite, after a mistake. */
  giveOrder(uuid: string, cosmetics: string[], source: string, ref: string) {
    for (const cosmetic of cosmetics) this.#give(uuid, cosmetic, source, ref);
  }

  note(who: string, what: string, uuid: string, about: string) {
    this.#log(who, what, uuid, about);
  }

  /** Mojang said that this account is called this now. Only for show, and only kept of players who own something. */
  signedIn(uuid: string, name: string) {
    if (this.#db.run("UPDATE players SET name = ? WHERE uuid = ? AND name IS NOT ?", name, uuid, name)) this.onRename(uuid);
  }

  /** What `uuid` paid for, presents to others too. What somebody gave them isn't there: its price is the giver's business. */
  purchases(uuid: string) {
    return this.#db.all("SELECT product, amount, currency, state, at AS created FROM orders WHERE coalesce(giver, uuid) = ? ORDER BY at DESC, rowid DESC LIMIT 100", uuid);
  }

  history(uuid: string) {
    return this.#db.all("SELECT * FROM log WHERE uuid = ? ORDER BY at, rowid", uuid);
  }

  /** From now on something is kept of `uuid`. */
  known(uuid: string, name?: string) {
    if (!UUID.test(uuid)) throw new Refused(400, "no such player");
    this.#db.run("INSERT OR IGNORE INTO players (uuid) VALUES (?)", uuid);
    if (name) this.signedIn(uuid, name);
  }

  #give(uuid: string, cosmetic: string, source: string, ref: string): boolean {
    const now = Date.now();
    this.#db.run("INSERT INTO owned VALUES (?, ?, ?) ON CONFLICT DO NOTHING", uuid, cosmetic, now);
    return this.#db.run("INSERT INTO reasons VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING", uuid, cosmetic, source, ref, now) > 0;
  }

  #take(uuid: string, cosmetic: string, source: string, ref: string): boolean {
    const gone = this.#db.run("DELETE FROM reasons WHERE uuid = ? AND cosmetic = ? AND source = ? AND ref = ?", uuid, cosmetic, source, ref) > 0;
    if (gone && !this.#db.all("SELECT 1 FROM reasons WHERE uuid = ? AND cosmetic = ? LIMIT 1", uuid, cosmetic).length) {
      this.onLose(uuid, cosmetic);
      this.#db.run("DELETE FROM owned WHERE uuid = ? AND cosmetic = ?", uuid, cosmetic);
    }
    return gone;
  }

  #log(who: string, what: string, uuid: string, about: string) {
    this.#db.run("INSERT INTO log VALUES (?, ?, ?, ?, ?)", Date.now(), who, what, uuid, about);
  }
}
