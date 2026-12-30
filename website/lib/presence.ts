import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Who is playing Koala Client right now. The game's `koala-marks` crate is the other side.
//
// Nothing is written to disk. The only thing kept is a list in memory: a player's UUID and when
// their game last spoke. Sign-in works as on a Minecraft server: the game tells Mojang it joins
// an id we made up, and we ask Mojang who did. The player's Minecraft token never comes here.

/** A player whose game goes quiet is forgotten after this. The game speaks every 5 minutes. */
export const PRESENCE_MS = 12 * 60_000;
const SIGN_IN_MS = 60_000;
const SESSION_MS = 12 * 3600_000;
/** How long the game may keep an answer about who plays, in seconds. */
const TTL = 60;
const MAX_ASKED = 64;
const MAX_CHECKS = 20;
/** What every sign-in id starts with ("koala code"). */
const SIGN_IN_ID = "c0a1ac0de";

type State = { key: Buffer; seen: Map<string, number>; checks: number; onSignIn?: (uuid: string, name: string) => void };

// Each route may load its own copy of this file, so the state lives on the process.
const shared = globalThis as typeof globalThis & { koalaPresence?: State };
const state: State = (shared.koalaPresence ??= { key: randomBytes(32), seen: new Map(), checks: 0 });

const sign = (kind: string, text: string, length: number) =>
  createHmac("sha256", state.key).update(`${kind}:${text}`).digest("hex").slice(0, length);

function signed(kind: string, text: string, mac: string): boolean {
  const right = Buffer.from(sign(kind, text, mac.length));
  const given = Buffer.from(mac);
  return right.length === given.length && timingSafeEqual(right, given);
}

const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const refuse = (status: number, error: string) => answer({ error }, status);

/** The request's JSON object, or null if it is too long or isn't one. */
export async function read(request: Request, longest = 4096): Promise<Record<string, unknown> | null> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const parts: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > longest) {
        await reader.cancel();
        return null;
      }
      parts.push(value);
    }
    const body: unknown = JSON.parse(Buffer.concat(parts).toString("utf8"));
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Hands out a one-time id for the game to join at Mojang: 40 lowercase hex digits that start with
 * SIGN_IN_ID, the only form the game takes. A Minecraft server's login never looks like that (one of
 * 40 digits starts with 1 to 7). Mojang refuses ids with other letters. It carries its own proof, so none are stored.
 */
export function start(now = Date.now()): Response {
  const text = Math.floor(now / 1000).toString(16).padStart(8, "0") + randomBytes(4).toString("hex").slice(1);
  return answer({ server_id: `${SIGN_IN_ID}${text}${sign("start", text, 16)}` });
}

/** Asks Mojang which account joined that id, and gives it a session. */
export async function finish(request: Request, now = Date.now()): Promise<Response> {
  const body = await read(request);
  const id = body?.server_id;
  const name = body?.name;
  if (typeof id !== "string" || !/^c0a1ac0de[0-9a-f]{31}$/.test(id) || typeof name !== "string" || !/^\w{1,16}$/.test(name)) {
    return refuse(400, "bad request");
  }
  const text = id.slice(9, 24);
  const age = now - parseInt(text.slice(0, 8), 16) * 1000;
  if (!signed("start", text, id.slice(24)) || age > SIGN_IN_MS) return refuse(401, "sign in again");
  if (state.checks >= MAX_CHECKS) return refuse(503, "busy");

  state.checks++;
  let uuid: unknown;
  let called: unknown;
  try {
    const url = `https://sessionserver.mojang.com/session/minecraft/hasJoined?username=${name}&serverId=${id}`;
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (res.status === 204) return refuse(401, "Mojang doesn't know this sign-in");
    if (!res.ok) return refuse(502, "Mojang did not answer");
    ({ id: uuid, name: called } = (await res.json()) as { id?: unknown; name?: unknown });
  } catch {
    return refuse(502, "Mojang did not answer");
  } finally {
    state.checks--;
  }
  if (typeof uuid !== "string" || !/^[0-9a-f]{32}$/.test(uuid)) return refuse(502, "Mojang did not answer");

  const known = typeof called === "string" && /^\w{1,16}$/.test(called) ? called : name;
  state.onSignIn?.(uuid, known);
  // Who it is, as Mojang says: a game that switches accounts checks that it got the one it asked for.
  return answer({ ...sessionOf(uuid, now), uuid, name: known });
}

/** A session for a player whose account was checked. Never call it with anything a request says. */
export function sessionOf(uuid: string, now = Date.now()) {
  const session = `${uuid}.${now + SESSION_MS}`;
  return { session: `${session}.${sign("session", session, 64)}`, expires_in: SESSION_MS / 1000 };
}

/** The player whose session this request has, or null. */
export function signedInAs(request: Request, now = Date.now()): string | null {
  const [, uuid, until, mac] = /^Bearer ([0-9a-f]{32})\.(\d{1,16})\.([0-9a-f]{64})$/.exec(request.headers.get("authorization") ?? "") ?? [];
  return uuid && signed("session", `${uuid}.${until}`, mac) && Number(until) > now ? uuid : null;
}

/** Calls `f` with each account Mojang confirms, under the name it has there. */
export function onSignIn(f: (uuid: string, name: string) => void) {
  state.onSignIn = f;
}

/** "I play Koala" (`listed: true`), or "forget me". */
export async function presence(request: Request, now = Date.now()): Promise<Response> {
  const uuid = signedInAs(request, now);
  if (!uuid) return refuse(401, "sign in again");
  const listed = (await read(request))?.listed;
  if (typeof listed !== "boolean") return refuse(400, "bad request");

  // Put back at the end, so the map stays in the order players were last seen.
  state.seen.delete(uuid);
  if (listed) state.seen.set(uuid, now);
  for (const [old, at] of state.seen) {
    if (now - at < PRESENCE_MS) break;
    state.seen.delete(old);
  }
  return answer({ listed });
}

/** Which of `players` play Koala now. */
export const playing = (players: unknown[], now = Date.now()) =>
  players.filter((uuid): uuid is string => typeof uuid === "string" && now - (state.seen.get(uuid) ?? -Infinity) < PRESENCE_MS);

/** Which of the players asked about play Koala now. `players` (cosmetics) is always empty: see api/cosmetics.ts. */
export async function worn(request: Request, now = Date.now()): Promise<Response> {
  const asked = (await read(request))?.players;
  if (!Array.isArray(asked) || asked.length > MAX_ASKED) return refuse(400, "bad request");
  return answer({ ttl: TTL, players: {}, horizon: playing(asked, now) });
}
