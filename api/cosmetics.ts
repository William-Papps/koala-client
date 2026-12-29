// Who owns which cosmetic, and what they wear. The game's `horizon-cosmetics` crate is the other
// side. The files themselves are released content (content.ts), which games get from the content
// server; this only says ids, so when it is down nobody loses anything but changes.
//
// Kept on disk: for a player who owns something, their UUID, name, what they own and wear, and the
// orders it came with. For anybody else, nothing. No payment data, addresses or e-mails, ever.
//
// Ownership is only ever changed by `grant`, `fulfil` and their opposites, which no request of a
// player reaches: the administrator's command calls them today, a payment provider's checked
// webhook can later. Every change is in `log`.
import { mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Content } from "./content.ts";

/** Which slots there are is for the catalogue to say. */
const SLOT = /^[a-z_]{1,20}$/;
const UUID = /^[0-9a-f]{32}$/;
/** How long a game may keep an answer when it can't watch, in seconds. */
export const TTL = 60;
export const MAX_ASKED = 64;
export const MAX_WATCHED = 512;
/** A watch is answered after this at the latest: shorter than any proxy's patience. */
const WATCH_MS = 25_000;
const BACKUPS = 14;

type Watch = { players: string[]; since: number; done: (answer: object) => void };
export type Order = { source: string; ref: string; uuid: string; name?: string; product: string; amount: number; currency: string };

/** What is refused, with the status the game reads. */
export class Refused extends Error {
  readonly status: number;
  constructor(status: number, why: string) {
    super(why);
    this.status = status;
  }
}

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = FULL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 3000;
  CREATE TABLE IF NOT EXISTS players (
    uuid TEXT PRIMARY KEY, name TEXT, visible INTEGER NOT NULL DEFAULT 1, rev INTEGER NOT NULL DEFAULT 0) STRICT;
  CREATE INDEX IF NOT EXISTS players_rev ON players (rev);
  -- One line for each way a cosmetic was got: giving back one leaves the others.
  CREATE TABLE IF NOT EXISTS owned (
    uuid TEXT NOT NULL REFERENCES players, cosmetic TEXT NOT NULL, source TEXT NOT NULL, ref TEXT NOT NULL, at INTEGER NOT NULL,
    PRIMARY KEY (uuid, cosmetic, source, ref)) STRICT;
  CREATE TABLE IF NOT EXISTS equipped (
    uuid TEXT NOT NULL REFERENCES players, slot TEXT NOT NULL, cosmetic TEXT NOT NULL, PRIMARY KEY (uuid, slot)) STRICT;
  CREATE TABLE IF NOT EXISTS orders (
    source TEXT NOT NULL, ref TEXT NOT NULL, uuid TEXT NOT NULL REFERENCES players, product TEXT NOT NULL,
    amount INTEGER NOT NULL, currency TEXT NOT NULL, state TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (source, ref)) STRICT;
  CREATE TABLE IF NOT EXISTS log (at INTEGER NOT NULL, who TEXT NOT NULL, what TEXT NOT NULL, uuid TEXT NOT NULL, about TEXT NOT NULL) STRICT;
`;

export class Cosmetics {
  readonly content: Content;
  readonly #db: DatabaseSync;
  readonly #folder: string | null;
  #watches = new Set<Watch>();
  #timer: NodeJS.Timeout | undefined;
  #told: number;

  /** `folder`: where the data is kept; null keeps it in memory (tests). */
  constructor(content: Content, folder: string | null) {
    this.content = content;
    this.#folder = folder;
    if (folder) mkdirSync(folder, { recursive: true });
    this.#db = new DatabaseSync(folder ? join(folder, "koala.db") : ":memory:");
    this.#db.exec(SCHEMA);
    this.#told = this.rev();
    content.onChange = () => this.#wake(() => true);
  }

  close() {
    clearInterval(this.#timer);
    this.#wake(() => true);
    this.#db.close();
  }

  #all(sql: string, ...values: (string | number)[]) {
    return this.#db.prepare(sql).all(...values) as Record<string, string | number>[];
  }

  #run(sql: string, ...values: (string | number)[]): number {
    return Number(this.#db.prepare(sql).run(...values).changes);
  }

  #whole<T>(change: () => T): T {
    this.#db.exec("BEGIN IMMEDIATE");
    try {
      const done = change();
      this.#db.exec("COMMIT");
      return done;
    } catch (error) {
      this.#db.exec("ROLLBACK");
      throw error;
    }
  }

  /** Counts the changes of what anybody wears. 1 at least: the game takes 0 for "can't be watched". */
  rev(): number {
    return Math.max(1, Number(this.#all("SELECT max(rev) AS rev FROM players")[0].rev ?? 0));
  }

  #changed(uuid: string) {
    this.#run("UPDATE players SET rev = (SELECT max(1, max(rev)) FROM players) + 1 WHERE uuid = ?", uuid);
  }

  #known(uuid: string, name?: string) {
    if (!UUID.test(uuid)) throw new Refused(400, "no such player");
    this.#run("INSERT OR IGNORE INTO players (uuid) VALUES (?)", uuid);
    if (name) this.signedIn(uuid, name);
  }

  #log(who: string, what: string, uuid: string, about: string) {
    this.#run("INSERT INTO log VALUES (?, ?, ?, ?, ?)", Date.now(), who, what, uuid, about);
  }

  // ----- What an administrator, or later a payment, changes -----

  grant(uuid: string, cosmetic: string, who = "admin", name?: string): boolean {
    if (!this.content.cosmetics.has(cosmetic)) throw new Refused(404, "no such cosmetic");
    return this.#whole(() => {
      this.#known(uuid, name);
      const new_ = this.#run("INSERT OR IGNORE INTO owned VALUES (?, ?, 'grant', '', ?)", uuid, cosmetic, Date.now());
      if (new_) this.#log(who, "grant", uuid, cosmetic);
      return new_ > 0;
    });
  }

  /** Takes back a grant. What was bought stays: that is `undo`'s. */
  revoke(uuid: string, cosmetic: string, who = "admin"): boolean {
    return this.#whole(() => {
      const gone = this.#run("DELETE FROM owned WHERE uuid = ? AND cosmetic = ? AND source = 'grant'", uuid, cosmetic);
      if (gone) this.#log(who, "revoke", uuid, cosmetic);
      this.#undress(uuid);
      return gone > 0;
    });
  }

  /**
   * An order that was paid: gives what its product gives. The same order again changes nothing, as a
   * payment provider repeats its messages.
   */
  fulfil(order: Order): boolean {
    const product = this.content.products.get(order.product);
    if (!product?.cosmetics?.length) throw new Refused(404, "no such product");
    if (!order.source || !order.ref || !Number.isSafeInteger(order.amount) || order.amount < 0) throw new Refused(400, "bad order");
    return this.#whole(() => {
      this.#known(order.uuid, order.name);
      const now = Date.now();
      const new_ = this.#run(
        "INSERT OR IGNORE INTO orders VALUES (?, ?, ?, ?, ?, ?, 'paid', ?)",
        order.source, order.ref, order.uuid, order.product, order.amount, order.currency, now,
      );
      if (!new_) return false;
      for (const id of product.cosmetics ?? []) this.#run("INSERT OR IGNORE INTO owned VALUES (?, ?, ?, ?, ?)", order.uuid, id, order.source, order.ref, now);
      this.#log(order.source, "order", order.uuid, `${order.product} ${order.ref}`);
      return true;
    });
  }

  /** A refund or a chargeback: takes back what that order gave, and nothing else. */
  undo(source: string, ref: string): boolean {
    return this.#whole(() => {
      const [order] = this.#all("SELECT uuid FROM orders WHERE source = ? AND ref = ? AND state = 'paid'", source, ref);
      if (!order) return false;
      this.#run("UPDATE orders SET state = 'refunded' WHERE source = ? AND ref = ?", source, ref);
      this.#run("DELETE FROM owned WHERE source = ? AND ref = ?", source, ref);
      this.#log(source, "undo", String(order.uuid), ref);
      this.#undress(String(order.uuid));
      return true;
    });
  }

  /** Takes off what is no longer owned. */
  #undress(uuid: string) {
    const off = this.#run("DELETE FROM equipped WHERE uuid = ? AND cosmetic NOT IN (SELECT cosmetic FROM owned WHERE uuid = ?)", uuid, uuid);
    if (off) this.#changed(uuid);
  }

  // ----- What a player asks, once signed in -----

  /** Mojang said that this account is called this now. Kept only of players who own something. */
  signedIn(uuid: string, name: string) {
    const renamed = this.#run("UPDATE players SET name = ? WHERE uuid = ? AND name IS NOT ?", name, uuid, name);
    if (renamed) this.#changed(uuid);
  }

  me(uuid: string, name = "") {
    const [player] = this.#all("SELECT name, visible FROM players WHERE uuid = ?", uuid);
    const owned = this.#all("SELECT DISTINCT cosmetic FROM owned WHERE uuid = ? ORDER BY cosmetic", uuid).map((o) => String(o.cosmetic));
    const equipped = this.#all("SELECT slot, cosmetic FROM equipped WHERE uuid = ?", uuid);
    const items: Record<string, object> = {};
    for (const id of owned) {
      const c = this.content.cosmetics.get(id);
      const hash = this.content.item(id);
      if (c && hash) items[id] = { hash, slot: c.slot, name: c.name, conflicts: c.conflicts };
    }
    return {
      uuid,
      name: player?.name ?? name,
      visible: player ? player.visible === 1 : true,
      owned,
      equipped: Object.fromEntries(equipped.map((e) => [e.slot, e.cosmetic])),
      items,
      purchases: this.#all("SELECT product, amount, currency, state, at AS created FROM orders WHERE uuid = ? ORDER BY at DESC LIMIT 100", uuid),
    };
  }

  equip(uuid: string, slot: unknown, cosmetic: unknown) {
    if (typeof slot !== "string" || !SLOT.test(slot)) throw new Refused(400, "no such slot");
    if (cosmetic !== null && typeof cosmetic !== "string") throw new Refused(400, "bad request");
    this.#whole(() => {
      let changed = 0;
      if (cosmetic === null) {
        changed = this.#run("DELETE FROM equipped WHERE uuid = ? AND slot = ?", uuid, slot);
      } else {
        if (!this.#all("SELECT 1 FROM owned WHERE uuid = ? AND cosmetic = ? LIMIT 1", uuid, cosmetic).length) throw new Refused(403, "not owned");
        const c = this.content.cosmetics.get(cosmetic);
        if (!c || !this.content.item(cosmetic)) throw new Refused(409, "not there now");
        if (c.slot !== slot) throw new Refused(400, "worn elsewhere");
        // What can't be worn with it, by its own word or the other's, comes off.
        for (const worn of this.#all("SELECT slot, cosmetic FROM equipped WHERE uuid = ? AND slot <> ?", uuid, slot)) {
          const theirs = this.content.cosmetics.get(String(worn.cosmetic))?.conflicts ?? [];
          if (c.conflicts.includes(String(worn.slot)) || theirs.includes(slot)) changed += this.#run("DELETE FROM equipped WHERE uuid = ? AND slot = ?", uuid, worn.slot);
        }
        changed += this.#run(
          "INSERT INTO equipped VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET cosmetic = excluded.cosmetic WHERE cosmetic <> excluded.cosmetic",
          uuid, slot, cosmetic,
        );
      }
      if (changed) this.#changed(uuid);
    });
    this.#look();
    return this.me(uuid);
  }

  setVisible(uuid: string, visible: unknown) {
    if (typeof visible !== "boolean") throw new Refused(400, "bad request");
    // Nothing is kept of a player who owns nothing: nobody would see a difference.
    if (this.#run("UPDATE players SET visible = ? WHERE uuid = ? AND visible <> ?", Number(visible), uuid, Number(visible))) {
      this.#changed(uuid);
      this.#look();
    }
    return { ...this.me(uuid), visible };
  }

  // ----- What everybody asks: no account needed -----

  /** What each of `players` wears, and under which name; who wears nothing isn't there. */
  worn(players: string[]) {
    const marks = players.map(() => "?").join();
    const rows = players.length
      ? this.#all(`SELECT e.uuid, e.cosmetic, p.name FROM equipped e JOIN players p USING (uuid) WHERE p.visible = 1 AND e.uuid IN (${marks}) ORDER BY e.uuid, e.slot`, ...players)
      : [];
    const worn: Record<string, { id: string; hash: string }[]> = {};
    const names: Record<string, string> = {};
    for (const { uuid, cosmetic, name } of rows) {
      const id = String(cosmetic);
      // One that isn't there now is named all the same: a game shows it as soon as it is.
      (worn[uuid] ??= []).push({ id, hash: this.content.item(id) ?? "0" });
      if (name) names[uuid] = String(name);
    }
    return { ttl: TTL, players: worn, names, rev: this.rev(), content: this.content.revision };
  }

  /** Answers once one of `players` changed after `since`, there is new content, or time is up. */
  watch(players: string[], since: number, gone: AbortSignal): Promise<object> {
    const changed = this.#since(since, new Set(players));
    if (changed.length || gone.aborted) return Promise.resolve(this.#says(changed));
    return new Promise((resolve) => {
      const watch: Watch = {
        players,
        since,
        done: (answer) => {
          clearTimeout(timer);
          this.#watches.delete(watch);
          resolve(answer);
        },
      };
      const timer = setTimeout(() => watch.done(this.#says([])), WATCH_MS * (0.8 + 0.2 * Math.random()));
      gone.addEventListener("abort", () => watch.done({}), { once: true });
      if (!this.#watches.size) this.#told = this.rev();
      this.#watches.add(watch);
      // The administrator's command writes to the same data from a process of its own.
      this.#timer ??= setInterval(() => this.#look(), 250).unref();
    });
  }

  get watching() {
    return this.#watches.size;
  }

  #says(changed: string[]) {
    return { rev: this.rev(), changed, content: this.content.revision };
  }

  #since(since: number, players: Set<string>): string[] {
    return this.#all("SELECT uuid FROM players WHERE rev > ?", since)
      .map((p) => String(p.uuid))
      .filter((uuid) => players.has(uuid));
  }

  /** Tells those who watch what changed since the last look. */
  #look() {
    if (!this.#watches.size) {
      clearInterval(this.#timer);
      this.#timer = undefined;
      return;
    }
    const rev = this.rev();
    if (rev === this.#told) return;
    const changed = new Set(this.#all("SELECT uuid FROM players WHERE rev > ?", this.#told).map((p) => String(p.uuid)));
    this.#told = rev;
    this.#wake((w) => w.players.some((p) => changed.has(p)));
  }

  #wake(which: (watch: Watch) => boolean) {
    for (const watch of [...this.#watches]) {
      if (which(watch)) watch.done(this.#says(this.#since(watch.since, new Set(watch.players))));
    }
  }

  // ----- Looking after it -----

  history(uuid: string) {
    return this.#all("SELECT * FROM log WHERE uuid = ? ORDER BY at", uuid);
  }

  /** A whole copy of the data beside it, one for each day, the last two weeks'. */
  backUp(now = new Date()): string | null {
    if (!this.#folder) return null;
    const folder = join(this.#folder, "backup");
    mkdirSync(folder, { recursive: true });
    const name = join(folder, `koala-${now.toISOString().slice(0, 10)}.db`);
    // Beside it first: the day's earlier copy goes only when the new one is whole.
    const half = `${name}.part`;
    rmSync(half, { force: true });
    this.#db.prepare("VACUUM INTO ?").run(half);
    renameSync(half, name);
    const old = readdirSync(folder).filter((f) => /^koala-\d{4}-\d\d-\d\d\.db$/.test(f)).sort().slice(0, -BACKUPS);
    for (const f of old) rmSync(join(folder, f));
    return name;
  }
}
