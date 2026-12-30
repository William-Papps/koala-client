// Free cosmetics that some accounts may have once, for good: the beta testers' now. An administrator
// says who (koala-admin.ts); the player takes it. The table has one line for each account and reward, so
// nobody takes one twice, whatever they send.
import type { Content } from "./content.ts";
import type { Database } from "./database.ts";
import { type Ownership, Refused } from "./ownership.ts";

/** `cosmetic` is what it is known by; who takes it gets everything that the product of that name has (one for each shoulder, say). */
export const REWARDS: Record<string, { cosmetic: string; name: string }> = {
  beta: { cosmetic: "koala_buddy", name: "Beta reward" },
};
export type State = "none" | "waiting" | "taken back" | "delivered" | "owned";

export class Rewards {
  readonly #db: Database;
  readonly #ownership: Ownership;
  readonly #content: Content;

  constructor(db: Database, ownership: Ownership, content: Content) {
    this.#db = db;
    this.#ownership = ownership;
    this.#content = content;
  }

  state(reward: string, uuid: string): State {
    if (!Object.hasOwn(REWARDS, reward)) throw new Refused(404, "no such reward");
    const [line] = this.#db.all("SELECT eligible, outcome FROM rewards WHERE reward = ? AND uuid = ?", reward, uuid);
    if (!line) return "none";
    return (line.outcome as State) ?? (line.eligible ? "waiting" : "taken back");
  }

  /** `uuid` may have it. False: they may already, or had it. */
  allow(reward: string, uuid: string, who: string, reason: string, name?: string): boolean {
    return this.#db.whole(() => {
      const state = this.state(reward, uuid);
      if (state !== "none" && state !== "taken back") return false;
      this.#ownership.known(uuid, name);
      this.#db.run(
        "INSERT INTO rewards (reward, uuid, eligible, at, who, reason) VALUES (?, ?, 1, ?, ?, ?) ON CONFLICT DO UPDATE SET eligible = 1, at = excluded.at, who = excluded.who, reason = excluded.reason",
        reward, uuid, Date.now(), who, reason,
      );
      this.#ownership.note(who, `${reward} allowed`, uuid, reason);
      return true;
    });
  }

  /** They may not after all. Who took it already keeps it: false. */
  disallow(reward: string, uuid: string, who: string, reason: string): boolean {
    return this.#db.whole(() => {
      if (this.state(reward, uuid) !== "waiting") return false;
      this.#db.run("UPDATE rewards SET eligible = 0, at = ?, who = ?, reason = ? WHERE reward = ? AND uuid = ?", Date.now(), who, reason, reward, uuid);
      this.#ownership.note(who, `${reward} taken back`, uuid, reason);
      return true;
    });
  }

  /** What `uuid` can take now. */
  waiting(uuid: string) {
    return this.#db
      .all("SELECT reward FROM rewards WHERE uuid = ? AND eligible = 1 AND outcome IS NULL", uuid)
      .map(({ reward }) => ({ id: String(reward), ...REWARDS[String(reward)] }))
      .filter((r) => r.cosmetic && this.#content.item(r.cosmetic));
  }

  /**
   * The player takes it. Who owns the cosmetic already keeps that as it is, and the reward counts as had:
   * it only becomes one more reason to own it, so a later refund of their own purchase leaves it.
   */
  async claim(reward: unknown, uuid: string): Promise<State> {
    if (typeof reward !== "string" || !Object.hasOwn(REWARDS, reward)) throw new Refused(404, "no such reward");
    const { cosmetic } = REWARDS[reward];
    const all = [...new Set([cosmetic, ...(this.#content.products.get(cosmetic)?.cosmetics ?? [])])];
    const ready = (await Promise.all(all.map((c) => this.#content.ready(c)))).every(Boolean);
    return this.#db.whole(() => {
      const state = this.state(reward, uuid);
      if (state === "delivered" || state === "owned") return state;
      if (state !== "waiting") throw new Refused(403, "this account can't have it", "not_eligible");
      if (!ready) throw new Refused(409, "it isn't there now", "unavailable");
      const outcome = all.every((c) => this.#ownership.owns(uuid, c)) ? "owned" : "delivered";
      for (const c of all) this.#ownership.grant(uuid, c, "reward", undefined, reward);
      this.#db.run("UPDATE rewards SET claimed = ?, outcome = ? WHERE reward = ? AND uuid = ?", Date.now(), outcome, reward, uuid);
      return outcome;
    });
  }
}
