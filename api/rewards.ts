// Free cosmetics that some accounts may have once, for good: the beta testers' now. An administrator
// hands it out for a Discord ticket (`award`), or says who may take it (`allow`). The tables have one line
// for each Minecraft account and one for each Discord account, so nobody gets one twice.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Content } from "./content.ts";
import type { Database } from "./database.ts";
import { type Ownership, Refused } from "./ownership.ts";

/** `cosmetic` is what it is known by; who takes it gets everything that the product of that name has (one for each shoulder, say). */
export const REWARDS: Record<string, { cosmetic: string; name: string }> = {
  beta: { cosmetic: "koala_buddy", name: "Beta reward" },
};
/** Without letters that look like a digit. */
const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const DISCORD = /^\d{17,20}$/;
/** Whom an administrator hands it to: the ticket is their own name for it, such as `claim-0012`. */
export type Claim = { uuid: string; name?: string; discord: string; ticket: string; code: string };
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

  /**
   * What the launcher shows the account that is signed in, and nobody else. Who can say it has started Koala
   * Client with that account. Null: they had the reward.
   */
  code(reward: string, uuid: string): string | null {
    const state = this.state(reward, uuid);
    return state === "delivered" || state === "owned" ? null : this.#code(reward, uuid);
  }

  #code(reward: string, uuid: string): string {
    const [about] = this.#db.all("SELECT value FROM about WHERE what = 'claim secret'");
    const bytes = createHmac("sha256", String(about.value)).update(`${reward} ${uuid}`).digest();
    const said = [...bytes.subarray(0, 8)].map((b) => LETTERS[b & 31]).join("");
    return `KOALA-${said.slice(0, 4)}-${said.slice(4)}`;
  }

  /** The claim that counts for this Minecraft or Discord account. */
  claimed(reward: string, by: "uuid" | "discord", value: string) {
    return this.#db.all(`SELECT id, uuid, discord, ticket, at, who FROM claims WHERE reward = ? AND ${by} = ? AND undone IS NULL`, reward, value)[0] ?? null;
  }

  /** Every claim there was, the undone ones too. */
  claims(reward: string) {
    return this.#db.all("SELECT c.*, p.name FROM claims c JOIN players p USING (uuid) WHERE reward = ? ORDER BY c.id", reward);
  }

  /**
   * Gives it at once, for a Discord ticket: once for each Minecraft account and each Discord account. The same
   * claim again changes nothing (false). Anything else that was there before is refused, and says why.
   */
  async award(reward: string, claim: Claim, who: string): Promise<boolean> {
    const { uuid, name, discord, ticket, code } = claim;
    if (!Object.hasOwn(REWARDS, reward)) throw new Refused(404, "no such reward");
    if (!DISCORD.test(discord)) throw new Refused(400, "a Discord user ID is 17 to 20 digits, not a name");
    if (!/^[\w .#:/-]{1,80}$/.test(ticket)) throw new Refused(400, "which ticket? A short name such as claim-0012");
    const { cosmetic } = REWARDS[reward];
    const all = [...new Set([cosmetic, ...(this.#content.products.get(cosmetic)?.cosmetics ?? [])])];
    const ready = (await Promise.all(all.map((c) => this.#content.ready(c)))).every(Boolean);
    return this.#db.whole(() => {
      const mine = this.claimed(reward, "uuid", uuid);
      if (mine?.discord === discord) return false;
      if (mine) throw new Refused(409, `this Minecraft account had it already, for Discord user ${mine.discord} in ticket ${mine.ticket}`);
      const other = this.claimed(reward, "discord", discord);
      if (other) throw new Refused(409, `this Discord user had it already, for Minecraft account ${other.uuid} in ticket ${other.ticket}`);
      const state = this.state(reward, uuid);
      if (state === "delivered" || state === "owned") throw new Refused(409, "this Minecraft account had it already, without a ticket");
      const [right, said] = [this.#code(reward, uuid), code.trim().toUpperCase()].map((c) => Buffer.from(c));
      if (right.length !== said.length || !timingSafeEqual(right, said)) throw new Refused(403, "the claim code isn't this Minecraft account's: ask the player for the one in their launcher, on the Wardrobe page");
      if (!ready) throw new Refused(409, "the cosmetic isn't in the released content now");
      this.#ownership.known(uuid, name);
      const now = Date.now();
      const outcome = all.every((c) => this.#ownership.owns(uuid, c)) ? "owned" : "delivered";
      this.#db.run("INSERT INTO claims (reward, uuid, discord, ticket, at, who) VALUES (?, ?, ?, ?, ?, ?)", reward, uuid, discord, ticket, now, who);
      this.#db.run(
        "INSERT INTO rewards VALUES (?, ?, 1, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET eligible = 1, at = excluded.at, who = excluded.who, reason = excluded.reason, claimed = excluded.claimed, outcome = excluded.outcome",
        reward, uuid, now, who, `ticket ${ticket}`, now, outcome,
      );
      for (const c of all) this.#ownership.grant(uuid, c, who, undefined, reward);
      this.#ownership.note(who, `${reward} award`, uuid, `Discord ${discord}, ticket ${ticket}`);
      return true;
    });
  }

  /** After a mistake: takes the reward back, and both accounts may have it again. What they own for another reason stays. */
  unaward(reward: string, uuid: string, who: string, reason: string): boolean {
    return this.#db.whole(() => {
      const claim = this.claimed(reward, "uuid", uuid);
      if (!claim) return false;
      this.#db.run("UPDATE claims SET undone = ?, undone_who = ?, undone_reason = ? WHERE id = ?", Date.now(), who, reason, claim.id);
      this.#db.run("UPDATE rewards SET eligible = 0, claimed = NULL, outcome = NULL, at = ?, who = ?, reason = ? WHERE reward = ? AND uuid = ?", Date.now(), who, reason, reward, uuid);
      for (const { cosmetic } of this.#db.all("SELECT cosmetic FROM reasons WHERE uuid = ? AND source = 'reward' AND ref = ?", uuid, reward)) this.#ownership.takeReward(uuid, String(cosmetic), reward);
      this.#ownership.note(who, `${reward} undo`, uuid, `Discord ${claim.discord}, ticket ${claim.ticket}: ${reason}`);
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
