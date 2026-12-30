// The store: what is for sale, buying it with Leaves, and giving it to somebody. All of it is decided
// here. The game says which product and which price it showed; when either isn't so any more, nothing
// happens and it asks the player again.
//
// Taking the Leaves, writing the order, giving the cosmetic and telling who got it are one step
// (`Database.whole`): all of it happened, or none. A game that never got the answer sends the same
// request again, under the same key, and is told what happened the first time.
//
// For sale is only what the signed catalogue calls available, with a price in Leaves, whose files are
// there, and that an administrator put up (`offers`). So neither a new catalogue nor a command alone
// can sell something that isn't ready.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { type Content, type Product, during } from "./content.ts";
import type { Cosmetics } from "./cosmetics.ts";
import type { Database } from "./database.ts";
import { Disputes } from "./disputes.ts";
import { NAME, type Names } from "./names.ts";
import { type Ownership, Refused } from "./ownership.ts";
import { Rewards } from "./rewards.ts";
import { CURRENCY, type Line, SOURCE, Wallet, newId } from "./wallet.ts";

/** How long a shown recipient can be confirmed. */
const GIFT_MS = 5 * 60_000;
/** Names one account may look up in a minute. */
const LOOKUPS = 10;
const KEY = /^[A-Za-z0-9-]{16,64}$/;

/** The price now, as the game works it out too. Null: it has none in Leaves. */
export function priceOf(p: Product, now = Date.now()): { price: number; was: number } | null {
  const was = p.price?.[CURRENCY];
  if (!Number.isSafeInteger(was) || !was || was < 1) return null;
  const off = p.discount && during(p.discount, now) ? Math.min(100, p.discount.percent) : 0;
  const price = was - Math.floor((was * off) / 100);
  return price > 0 ? { price, was } : null;
}

export class Shop {
  readonly wallet: Wallet;
  readonly rewards: Rewards;
  readonly disputes: Disputes;
  readonly names: Names;
  readonly #db: Database;
  readonly #content: Content;
  readonly #ownership: Ownership;
  readonly #secret = randomBytes(32);
  readonly #lookups = new Map<string, number[]>();

  constructor(db: Database, cosmetics: Cosmetics, names: Names) {
    this.#db = db;
    this.#content = cosmetics.content;
    this.#ownership = cosmetics.ownership;
    this.names = names;
    this.wallet = new Wallet(db);
    this.rewards = new Rewards(db, this.#ownership, this.#content);
    this.disputes = new Disputes(db, this.#ownership);
    cosmetics.more = (uuid) => ({ leaves: this.wallet.balance(uuid), notices: this.#notices(uuid), rewards: this.rewards.waiting(uuid), code: this.rewards.code("beta", uuid) });
  }

  // ----- What is for sale -----

  /** The product and its price when it can be bought this moment. */
  #offer(id: string): { product: Product; price: number; was: number } | null {
    const product = this.#content.products.get(id);
    if (!product?.cosmetics?.length || product.state !== "available" || !this.#content.on("store")) return null;
    if (!this.#db.all("SELECT 1 FROM offers WHERE product = ? AND open = 1", id).length) return null;
    const { limited } = product;
    if (limited && !during(limited)) return null;
    if (limited?.supply && Number(this.#db.all("SELECT count(*) AS n FROM orders WHERE product = ? AND state = 'paid'", id)[0].n) >= limited.supply) return null;
    const price = priceOf(product);
    return price && { product, ...price };
  }

  async #ready(id: string): Promise<boolean> {
    for (const c of this.#content.products.get(id)?.cosmetics ?? []) if (!(await this.#content.ready(c))) return false;
    return true;
  }

  /** What anybody may see: each product that can be bought now, at which price. */
  async store() {
    const sale: Record<string, object> = {};
    for (const id of this.#content.products.keys()) {
      const offer = this.#offer(id);
      if (offer && (await this.#ready(id))) sale[id] = { price: offer.price, was: offer.was, giftable: offer.product.giftable === true };
    }
    return { currency: CURRENCY, sale };
  }

  /** Puts `id` up for sale or takes it down. False: it was so. */
  async setOpen(id: string, open: boolean, who: string, reason: string): Promise<boolean> {
    const product = this.#content.products.get(id);
    if (open) {
      if (!product) throw new Refused(404, "no such product in the released catalogue");
      if (product.state !== "available") throw new Refused(409, "the catalogue doesn't call it available");
      if (!priceOf(product)) throw new Refused(409, "it has no price in Leaves");
      if (!product.cosmetics?.length || !(await this.#ready(id))) throw new Refused(409, "the cosmetic's file isn't there, or isn't right");
    }
    const changed = this.#db.run(
      "INSERT INTO offers VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET open = excluded.open, at = excluded.at, who = excluded.who, reason = excluded.reason WHERE open <> excluded.open",
      id, Number(open), Date.now(), who, reason,
    );
    if (changed) this.#ownership.note(who, open ? "store enable" : "store disable", "", `${id}: ${reason}`);
    return changed > 0;
  }

  offers() {
    return [...this.#content.products.values()].map((p) => ({ product: p.id, name: p.name, cosmetics: p.cosmetics ?? [], state: p.state ?? "coming_soon", ...priceOf(p), giftable: p.giftable === true, onSale: this.#offer(p.id) !== null }));
  }

  // ----- Buying and giving -----

  /** Finds who `name` is, for the player to look at before they pay. */
  async recipient(uuid: string, body: Record<string, unknown>) {
    const { name, product } = body;
    if (typeof name !== "string" || typeof product !== "string") throw new Refused(400, "bad request");
    if (!NAME.test(name)) throw new Refused(404, "nobody is called that", "no_such_player");
    const offer = this.#offer(product);
    if (!offer) throw new Refused(409, "it isn't for sale", "unavailable");
    if (!offer.product.giftable) throw new Refused(409, "it can't be given", "not_giftable");
    this.#slow(uuid);
    const player = await this.names.find(name);
    if (!player) throw new Refused(404, "nobody is called that", "no_such_player");
    this.#mayGet(uuid, player.uuid, product);
    const until = Date.now() + GIFT_MS;
    const token = `${player.uuid}.${player.name}.${until}`;
    return { player, product, price: offer.price, balance: this.wallet.balance(uuid), until, token: `${token}.${this.#seal(uuid, token, product, offer.price)}` };
  }

  #mayGet(from: string, to: string, product: string) {
    if (from === to) throw new Refused(409, "that is you", "self_gift");
    // Not why: what somebody owns is theirs to tell.
    if (!this.#ownership.missing(to, product).length) throw new Refused(409, "they can't receive this", "cannot_receive");
  }

  #seal(from: string, token: string, product: string, price: number) {
    return createHmac("sha256", this.#secret).update(JSON.stringify([from, token, product, price])).digest("hex");
  }

  /** Whom a token that was shown to `from` names, for this product at this price. */
  #opened(from: string, token: string, product: string, price: number): { uuid: string; name: string } {
    const [, text, to, name, until, seal] = /^(([0-9a-f]{32})\.(\w{1,16})\.(\d{13}))\.([0-9a-f]{64})$/.exec(token) ?? [];
    if (!text || !timingSafeEqual(Buffer.from(seal), Buffer.from(this.#seal(from, text, product, price))) || Number(until) < Date.now()) {
      throw new Refused(409, "look up the player again", "gift_expired");
    }
    return { uuid: to, name };
  }

  #slow(uuid: string, now = Date.now()) {
    const lately = (this.#lookups.get(uuid) ?? []).filter((t) => now - t < 60_000);
    if (lately.length >= LOOKUPS) throw new Refused(429, "too many names at once", "slow_down");
    this.#lookups.set(uuid, [...lately, now]);
    if (this.#lookups.size > 5000) this.#lookups.delete(this.#lookups.keys().next().value ?? "");
  }

  /**
   * Buys for `uuid`, or for the player a `gift` token names. `account` is whose confirmation it was: a
   * session of another account never pays for it.
   */
  async order(uuid: string, body: Record<string, unknown>) {
    const { key, account, product, price, gift } = body;
    if (typeof key !== "string" || !KEY.test(key) || typeof product !== "string" || !Number.isSafeInteger(price)) throw new Refused(400, "bad request");
    if (gift !== undefined && gift !== null && typeof gift !== "string") throw new Refused(400, "bad request");
    if (account !== uuid) throw new Refused(409, "that was another account's", "wrong_account");
    const asked = createHash("sha256").update(JSON.stringify([product, price, gift ?? null])).digest("hex");
    const done = (line: Line, repeated: boolean) => ({ order: this.#order(line), repeated });
    const before = this.wallet.made(uuid, `order:${key}`, asked);
    if (before) return done(before, true);

    const ready = await this.#ready(product);
    return this.#db.whole(() => {
      // The same request may have come twice at once.
      const twin = this.wallet.made(uuid, `order:${key}`, asked);
      if (twin) return done(twin, true);
      const offer = this.#offer(product);
      if (!offer || !ready) throw new Refused(409, "it isn't for sale", "unavailable");
      if (offer.price !== price) throw new Refused(409, "the price is another one now", "price_changed");
      if (this.disputes.onHold(uuid)) throw new Refused(403, "this account can't buy now", "on_hold");
      let to: { uuid: string; name?: string } = { uuid };
      if (gift) {
        if (!offer.product.giftable) throw new Refused(409, "it can't be given", "not_giftable");
        to = this.#opened(uuid, gift, product, offer.price);
        this.#mayGet(uuid, to.uuid, product);
      } else if (!this.#ownership.missing(uuid, product).length) {
        throw new Refused(409, "they have it already", "owned");
      }
      const id = newId();
      const line = this.wallet.add({ uuid, delta: -offer.price, kind: gift ? "gift" : "purchase", who: "player", reason: product, key: `order:${key}`, request: asked }, id);
      const given = this.#ownership.fulfil({ source: SOURCE, ref: id, uuid: to.uuid, name: to.name, giver: gift ? uuid : undefined, product, amount: offer.price, currency: CURRENCY });
      if (given !== "given") throw new Refused(409, "they have it already", "owned");
      if (gift) this.notify(to.uuid, "gift", product, uuid);
      return done(line, false);
    });
  }

  #order(line: Line) {
    const [o] = this.#db.all("SELECT o.product, o.giver, o.uuid, p.name FROM orders o JOIN players p ON p.uuid = o.uuid WHERE o.source = ? AND o.ref = ?", SOURCE, line.id);
    return { id: line.id, product: o.product, price: -line.delta, balance: line.balance, at: line.at, to: o.giver ? { uuid: o.uuid, name: o.name } : null };
  }

  /**
   * Gives the Leaves of an order back. What they bought for themselves goes; what they gave stays with
   * who got it. Grants and deductions are undone by the wallet alone.
   */
  reverse(id: string, who: string, reason: string): { line: Line; took: string[]; stays: boolean } {
    const line = this.wallet.line(id);
    if (line.kind !== "purchase" && line.kind !== "gift") return { line: this.wallet.reverse(id, who, reason), took: [], stays: false };
    return this.#db.whole(() => {
      const back = this.wallet.undo(line, "refund", who, reason);
      const had = this.#ownership.owned(line.uuid);
      if (!this.disputes.settle(SOURCE, id, "refund", { who, note: reason, wallet: true })) throw new Refused(409, "the order can't be refunded", "undone");
      const has = this.#ownership.owned(line.uuid);
      return { line: back, took: had.filter((c) => !has.includes(c)), stays: line.kind === "gift" };
    });
  }

  // ----- What an account reads about itself -----

  notify(uuid: string, kind: "gift" | "grant", what: string, giver: string | null = null) {
    this.#db.run("INSERT INTO notices (uuid, kind, what, giver, at) VALUES (?, ?, ?, ?, ?)", uuid, kind, what, giver, Date.now());
  }

  #notices(uuid: string) {
    return this.#db
      .all("SELECT n.id, n.kind, n.what, n.at, p.name AS giver FROM notices n LEFT JOIN players p ON p.uuid = n.giver WHERE n.uuid = ? AND n.seen IS NULL ORDER BY n.id LIMIT 20", uuid)
      .map(({ id, kind, what, at, giver }) => {
        const product = kind === "gift" ? this.#content.products.get(String(what)) : undefined;
        const cosmetics = kind === "gift" ? (product?.cosmetics ?? []) : [String(what)];
        return { id, kind, name: product?.name ?? this.#content.cosmetics.get(cosmetics[0])?.name ?? String(what), cosmetics, from: giver, at };
      });
  }

  seen(uuid: string, ids: unknown) {
    if (!Array.isArray(ids) || ids.length > 50 || !ids.every((i) => Number.isSafeInteger(i))) throw new Refused(400, "bad request");
    for (const id of ids) this.#db.run("UPDATE notices SET seen = ? WHERE id = ? AND uuid = ? AND seen IS NULL", Date.now(), id, uuid);
  }

  /** Each change of the wallet, and what others gave: never what it cost them, nor an administrator's reasons. */
  history(uuid: string) {
    const name = (product: unknown) => this.#content.products.get(String(product))?.name ?? String(product);
    const lines = this.#db
      .all(
        `SELECT l.id, l.kind, l.delta, l.balance, l.at, o.product, p.name AS player, o.giver, o.state FROM ledger l
           LEFT JOIN orders o ON o.source = ?1 AND o.ref = coalesce(l.reverses, l.id) LEFT JOIN players p ON p.uuid = o.uuid
         WHERE l.uuid = ?2 ORDER BY l.seq DESC LIMIT 100`,
        SOURCE, uuid,
      )
      .map(({ id, kind, delta, balance, at, product, player, giver, state }) => ({ id, kind, delta, balance, at, product: product && name(product), to: giver ? player : null, refunded: kind !== "refund" && state === "refunded" }));
    const received = this.#db
      .all("SELECT o.product, o.at, p.name AS giver FROM orders o LEFT JOIN players p ON p.uuid = o.giver WHERE o.uuid = ? AND o.giver IS NOT NULL ORDER BY o.at DESC LIMIT 100", uuid)
      .map(({ product, at, giver }) => ({ product: name(product), at, from: giver }));
    return { account: uuid, leaves: this.wallet.balance(uuid), lines, received };
  }
}
