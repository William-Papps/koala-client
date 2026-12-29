// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { PRESENCE_MS, finish, presence, start, worn } from "../lib/presence.ts";

const ALEX = "a".repeat(32);
const STEVE = "b".repeat(32);

const post = (body: unknown, session?: string) =>
  new Request("http://localhost/", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: session ? { Authorization: `Bearer ${session}` } : {},
  });

/** Mojang's answer: this account joined, or nobody did. */
const mojang = (uuid: string | null) => {
  globalThis.fetch = async () => (uuid ? Response.json({ id: uuid, name: "Alex" }) : new Response(null, { status: 204 }));
};

async function signIn(uuid: string, now: number): Promise<string> {
  mojang(uuid);
  const { server_id } = await start(now).json();
  const res = await finish(post({ server_id, name: "Alex" }), now);
  assert.equal(res.status, 200);
  return (await res.json()).session;
}

const playing = async (now: number) => (await (await worn(post({ players: [ALEX, STEVE] }), now)).json()).horizon;

test("a player is shown while their game speaks, and only them", async () => {
  const now = Date.now();
  const session = await signIn(ALEX, now);
  assert.deepEqual(await playing(now), []);
  assert.equal((await presence(post({ listed: true }, session), now)).status, 200);
  assert.deepEqual(await playing(now), [ALEX]);
  assert.deepEqual(await playing(now + PRESENCE_MS), []);
  await presence(post({ listed: true }, session), now + 1000);
  assert.deepEqual(await playing(now + PRESENCE_MS), [ALEX]);
  await presence(post({ listed: false }, session), now + 2000);
  assert.deepEqual(await playing(now + 2000), []);
});

test("a sign-in id is c0a1ac0de and 31 hex digits, and Mojang is asked for exactly that", async () => {
  const now = Date.now();
  const { server_id } = await start(now).json();
  assert.match(server_id, /^c0a1ac0de[0-9a-f]{31}$/);
  assert.notEqual(server_id, (await start(now).json()).server_id);
  const asked: string[] = [];
  globalThis.fetch = async (url) => {
    asked.push(new URL(String(url)).searchParams.get("serverId") ?? "");
    return Response.json({ id: ALEX, name: "Alex" });
  };
  const short = server_id.slice(0, -1);
  for (const bad of [short, `-${short}`, `4${server_id.slice(1)}`, `k${server_id}`, server_id.toUpperCase(), `${server_id}0`, `${short}g`, `${server_id}\n`, "", 7]) {
    assert.equal((await finish(post({ server_id: bad, name: "Alex" }), now)).status, 400);
  }
  assert.deepEqual(asked, []);
  assert.equal((await finish(post({ server_id, name: "Alex" }), now)).status, 200);
  assert.deepEqual(asked, [server_id]);
});

test("nobody can speak for another account", async () => {
  const now = Date.now();
  const session = await signIn(ALEX, now);
  for (const bad of [session.replace(ALEX, STEVE), session.slice(0, -1) + (session.endsWith("0") ? "1" : "0"), "x", undefined]) {
    assert.equal((await presence(post({ listed: true }, bad), now)).status, 401);
  }
  assert.equal((await presence(post({ listed: true }, session), now + 13 * 3600_000)).status, 401);

  // Mojang saw no such sign-in; an id we never made; one that is too old.
  const { server_id } = await start(now).json();
  mojang(null);
  assert.equal((await finish(post({ server_id, name: "Alex" }), now)).status, 401);
  mojang(ALEX);
  assert.equal((await finish(post({ server_id: `c0a1ac0de${"0".repeat(31)}`, name: "Alex" }), now)).status, 401);
  assert.equal((await finish(post({ server_id, name: "Alex" }), now + 120_000)).status, 401);
  assert.equal((await finish(post({ server_id, name: "Alex&serverId=x" }), now)).status, 400);
});

test("broken and oversized requests are refused", async () => {
  for (const bad of ["", "[]", "null", "{", "{}", { players: "all" }, { players: Array(65).fill(ALEX) }, { players: ["c".repeat(5000)] }]) {
    assert.equal((await worn(post(bad))).status, 400);
  }
});
