// What each player wears, and who hears of a change. The game's `horizon-cosmetics` crate is the
// other side. What they own is ownership.ts's. The files themselves are released content
// (content.ts), which games get from the content server; this only says ids, so when it is down
// nobody loses anything but changes.
import type { Content } from "./content.ts";
import type { Database } from "./database.ts";
import { Ownership, Refused } from "./ownership.ts";

/** Which slots there are is for the catalogue to say. */
const SLOT = /^[a-z_]{1,20}$/;
/** How long a game may keep an answer when it can't watch, in seconds. */
export const TTL = 60;
export const MAX_ASKED = 64;
export const MAX_WATCHED = 512;
/** A watch is answered after this at the latest: shorter than any proxy's patience. */
const WATCH_MS = 25_000;

type Watch = { players: string[]; since: number; done: (answer: object) => void };

export class Cosmetics {
  readonly content: Content;
  readonly ownership: Ownership;
  /** What else an account's own answer says: shop.ts's part. */
  more: (uuid: string) => object = () => ({});
  readonly #db: Database;
  #watches = new Set<Watch>();
  #timer: NodeJS.Timeout | undefined;
  #told: number;

  constructor(content: Content, db: Database) {
    this.content = content;
    this.#db = db;
    this.ownership = new Ownership(db, content);
    this.ownership.onLose = (uuid, cosmetic) => {
      if (db.run("DELETE FROM equipped WHERE uuid = ? AND cosmetic = ?", uuid, cosmetic)) this.#changed(uuid);
    };
    this.ownership.onRename = (uuid) => this.#changed(uuid);
    this.#told = this.rev();
    content.onChange = () => this.#wake(() => true);
  }

  close() {
    clearInterval(this.#timer);
    this.#wake(() => true);
  }

  /** Counts the changes of what anybody wears. 1 at least: the game takes 0 for "can't be watched". */
  rev(): number {
    return Math.max(1, Number(this.#db.all("SELECT max(rev) AS rev FROM players")[0].rev ?? 0));
  }

  #changed(uuid: string) {
    this.#db.run("UPDATE players SET rev = (SELECT max(1, max(rev)) FROM players) + 1 WHERE uuid = ?", uuid);
  }

  // ----- What a player asks, once signed in -----

  me(uuid: string, name = "") {
    const [player] = this.#db.all("SELECT name, visible FROM players WHERE uuid = ?", uuid);
    const owned = this.ownership.owned(uuid);
    const equipped = this.#db.all("SELECT slot, cosmetic FROM equipped WHERE uuid = ?", uuid);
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
      purchases: this.ownership.purchases(uuid),
      ...this.more(uuid),
    };
  }

  equip(uuid: string, slot: unknown, cosmetic: unknown) {
    if (typeof slot !== "string" || !SLOT.test(slot)) throw new Refused(400, "no such slot");
    if (cosmetic !== null && typeof cosmetic !== "string") throw new Refused(400, "bad request");
    this.#db.whole(() => {
      let changed = 0;
      if (cosmetic === null) {
        changed = this.#db.run("DELETE FROM equipped WHERE uuid = ? AND slot = ?", uuid, slot);
      } else {
        if (!this.ownership.owns(uuid, cosmetic)) throw new Refused(403, "not owned");
        const c = this.content.cosmetics.get(cosmetic);
        if (!c || !this.content.item(cosmetic)) throw new Refused(409, "not there now");
        if (c.slot !== slot) throw new Refused(400, "worn elsewhere");
        // What can't be worn with it, by its own word or the other's, comes off.
        for (const worn of this.#db.all("SELECT slot, cosmetic FROM equipped WHERE uuid = ? AND slot <> ?", uuid, slot)) {
          const theirs = this.content.cosmetics.get(String(worn.cosmetic))?.conflicts ?? [];
          if (c.conflicts.includes(String(worn.slot)) || theirs.includes(slot)) changed += this.#db.run("DELETE FROM equipped WHERE uuid = ? AND slot = ?", uuid, worn.slot);
        }
        changed += this.#db.run(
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
    if (this.#db.run("UPDATE players SET visible = ? WHERE uuid = ? AND visible <> ?", Number(visible), uuid, Number(visible))) {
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
      ? this.#db.all(`SELECT e.uuid, e.cosmetic, p.name FROM equipped e JOIN players p USING (uuid) WHERE p.visible = 1 AND e.uuid IN (${marks}) ORDER BY e.uuid, e.slot`, ...players)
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
    return this.#db.all("SELECT uuid FROM players WHERE rev > ?", since)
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
    const changed = new Set(this.#db.all("SELECT uuid FROM players WHERE rev > ?", this.#told).map((p) => String(p.uuid)));
    this.#told = rev;
    this.#wake((w) => w.players.some((p) => changed.has(p)));
  }

  #wake(which: (watch: Watch) => boolean) {
    for (const watch of [...this.#watches]) {
      if (which(watch)) watch.done(this.#says(this.#since(watch.since, new Set(watch.players))));
    }
  }
}
