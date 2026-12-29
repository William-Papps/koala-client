// Which Minecraft Java account goes by a name right now, and what its head looks like. Mojang says so:
// a name only ever finds an account, and from there on the account's UUID is what counts.
import { offlineUuid } from "./made.ts";
import { Refused } from "./ownership.ts";

/** `skin`: the name of its picture at textures.minecraft.net; null: one of the game's own. */
export type Profile = { uuid: string; name: string; skin: string | null };

export const NAME = /^\w{1,16}$/;
const UUID = /^[0-9a-f]{32}$/;
const KEPT_MS = 60_000;
const MOST_KEPT = 2000;
const MOST_ASKED = 8;
/** How long Mojang is left alone after it said "too many". */
const PAUSE_MS = 30_000;

/** The skin's file name in a session server profile, and nothing else of it: no address is ever passed on. */
export function skinOf(profile: { properties?: { name: string; value: string }[] }): string | null {
  try {
    const value = profile.properties?.find((p) => p.name === "textures")?.value ?? "";
    const url = JSON.parse(Buffer.from(value, "base64").toString()).textures?.SKIN?.url;
    return /^https?:\/\/textures\.minecraft\.net\/texture\/([0-9a-f]{32,80})$/.exec(url)?.[1] ?? null;
  } catch {
    return null;
  }
}

export class Names {
  readonly #made: Map<string, string>;
  readonly #kept = new Map<string, { until: number; profile: Profile | null }>();
  #asking = 0;
  #pause = 0;

  /** `made`: made-up players of a development service. Their names never reach Mojang. */
  constructor(made: string[] = []) {
    this.#made = new Map(made.filter((n) => NAME.test(n)).map((n) => [n.toLowerCase(), n]));
  }

  /** The account called `name` now; null when nobody is. */
  async find(name: string): Promise<Profile | null> {
    if (!NAME.test(name)) return null;
    const made = this.#made.get(name.toLowerCase());
    if (made) return { uuid: offlineUuid(made), name: made, skin: null };
    return this.#once(`name:${name.toLowerCase()}`, async () => {
      const found = await this.#ask(`https://api.minecraftservices.com/minecraft/profile/lookup/name/${name}`);
      const uuid = String(found?.id ?? "").replaceAll("-", "").toLowerCase();
      if (!found || !UUID.test(uuid) || typeof found.name !== "string" || !NAME.test(found.name)) return null;
      return (await this.account(uuid).catch(() => null)) ?? { uuid, name: found.name, skin: null };
    });
  }

  /** The account `uuid`, as Mojang has it; null when there is none. */
  async account(uuid: string): Promise<Profile | null> {
    if (!UUID.test(uuid)) return null;
    for (const name of this.#made.values()) if (offlineUuid(name) === uuid) return { uuid, name, skin: null };
    return this.#once(uuid, async () => {
      const found = await this.#ask(`https://sessionserver.mojang.com/session/minecraft/profile/${uuid}`);
      if (found?.id !== uuid || typeof found.name !== "string" || !NAME.test(found.name)) return null;
      return { uuid, name: found.name, skin: skinOf(found) };
    });
  }

  async #once(key: string, ask: () => Promise<Profile | null>): Promise<Profile | null> {
    const kept = this.#kept.get(key);
    if (kept && kept.until > Date.now()) return kept.profile;
    const profile = await ask();
    this.#kept.delete(key);
    this.#kept.set(key, { until: Date.now() + KEPT_MS, profile });
    if (this.#kept.size > MOST_KEPT) this.#kept.delete(this.#kept.keys().next().value ?? "");
    return profile;
  }

  async #ask(url: string): Promise<any> {
    const busy = new Refused(503, "Mojang doesn't answer now", "busy");
    if (this.#asking >= MOST_ASKED || Date.now() < this.#pause) throw busy;
    this.#asking++;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: "error" });
      if (res.status === 404 || res.status === 204) return null;
      if (res.status === 429) this.#pause = Date.now() + PAUSE_MS;
      if (!res.ok) throw busy;
      return await res.json();
    } catch {
      throw busy;
    } finally {
      this.#asking--;
    }
  }
}
