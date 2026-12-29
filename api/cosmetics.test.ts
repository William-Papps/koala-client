// Run with: node --test api/cosmetics.test.ts
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { test } from "node:test";
import { onSignIn } from "../website/lib/presence.ts";
import { Content } from "./content.ts";
import { ALEX, HATS, KEY, STEVE, closing, hash, release, service } from "./fixtures.ts";
import { makeServer } from "./server.ts";

test("only what is owned goes on, and everybody sees it", async () => {
  const { cosmetics, ask, signIn } = await service("wear");
  const alex = await signIn("Alex");
  assert.deepEqual((await ask("GET", "/v1/me", undefined, alex)).body.owned, []);
  assert.equal((await ask("PUT", "/v1/equipped", { slot: "hat", item: "hat_a" }, alex)).status, 403);
  cosmetics.ownership.grant(ALEX, "hat_a", "test", "Alex");
  cosmetics.ownership.grant(ALEX, "wings_a");
  cosmetics.ownership.grant(ALEX, "cape_a");
  const put = async (slot: string, item: string | null) => (await ask("PUT", "/v1/equipped", { slot, item }, alex)).body.equipped;
  assert.deepEqual(await put("hat", "hat_a"), { hat: "hat_a" });
  assert.deepEqual(await put("wings", "wings_a"), { hat: "hat_a", wings: "wings_a" });
  // Wings and a cape don't go together, whichever comes second.
  assert.deepEqual(await put("cape", "cape_a"), { cape: "cape_a", hat: "hat_a" });
  assert.deepEqual(await put("wings", "wings_a"), { hat: "hat_a", wings: "wings_a" });
  assert.equal((await ask("PUT", "/v1/equipped", { slot: "cape", item: "hat_a" }, alex)).status, 400);

  // Without an account, in one request, with the name they go by.
  const seen = (await ask("POST", "/v1/worn", { players: [ALEX, STEVE] })).body;
  assert.deepEqual(seen.players, {
    [ALEX]: [
      { id: "hat_a", hash: hash("the file of hat_a") },
      { id: "wings_a", hash: hash("the file of wings_a") },
    ],
  });
  assert.deepEqual([seen.names, seen.content, seen.rev > 1], [{ [ALEX]: "Alex" }, 1, true]);

  assert.equal((await ask("PUT", "/v1/visible", { visible: false }, alex)).body.visible, false);
  assert.deepEqual((await ask("POST", "/v1/worn", { players: [ALEX] })).body.players, {});
  await ask("PUT", "/v1/visible", { visible: true }, alex);
  assert.deepEqual(await put("hat", null), { wings: "wings_a" });
  // Taken back: off at once.
  cosmetics.ownership.revoke(ALEX, "wings_a");
  assert.deepEqual((await ask("POST", "/v1/worn", { players: [ALEX] })).body.players, {});
});

test("nobody changes another's, or anything without a session", async () => {
  const { cosmetics, ask, signIn } = await service("session");
  cosmetics.ownership.grant(ALEX, "hat_a");
  const steve = await signIn("Steve");
  assert.equal((await ask("PUT", "/v1/equipped", { slot: "hat", item: "hat_a", uuid: ALEX }, steve)).status, 403);
  for (const bad of [undefined, "x", steve.replace(STEVE, ALEX), `${steve.slice(0, -1)}${steve.endsWith("0") ? "1" : "0"}`]) {
    assert.equal((await ask("GET", "/v1/me", undefined, bad)).status, 401);
    assert.equal((await ask("PUT", "/v1/equipped", { slot: "hat", item: "hat_a" }, bad)).status, 401);
  }
  for (const [path, body] of [["/v1/equipped", { slot: "Tail!", item: null }], ["/v1/equipped", { slot: "hat", item: 5 }], ["/v1/equipped", []], ["/v1/visible", { visible: "no" }]] as const) {
    assert.equal((await ask("PUT", path, body, steve)).status, 400, path);
  }
  for (const body of [{}, { players: "x" }, { players: Array(65).fill(ALEX) }, { players: [5] }]) {
    assert.equal((await ask("POST", "/v1/worn", body)).status, 400);
  }
  assert.equal((await ask("POST", "/v1/watch", { players: [ALEX], since: -1 })).status, 400);
  assert.deepEqual((await ask("POST", "/v1/worn", { players: ["' OR 1=1 --", ALEX.toUpperCase()] })).body.players, {});
  assert.equal((await ask("GET", "/v1/worn")).status, 405);
  assert.equal((await ask("GET", "/v1/equipped")).status, 405);
  // Someone who owns nothing leaves nothing behind.
  await ask("PUT", "/v1/visible", { visible: false }, steve);
  assert.equal(cosmetics.me(STEVE).visible, true);
});

test("who watches hears of a change at once, and of nothing else", async () => {
  const { base, content, cosmetics, ask, signIn } = await service("watch");
  cosmetics.ownership.grant(ALEX, "hat_a");
  cosmetics.ownership.grant(STEVE, "hat_a");
  const [alex, steve] = [await signIn("Alex"), await signIn("Steve")];
  const { rev } = (await ask("POST", "/v1/worn", { players: [ALEX] })).body;
  const from = Date.now();
  let heard: any = null;
  const watch = ask("POST", "/v1/watch", { players: [ALEX], since: rev }).then((a) => (heard = a.body));
  await ask("PUT", "/v1/equipped", { slot: "hat", item: "hat_a" }, steve);
  await new Promise((done) => setTimeout(done, 400));
  assert.equal(heard, null);
  await ask("PUT", "/v1/equipped", { slot: "hat", item: "hat_a" }, alex);
  await watch;
  assert.deepEqual(heard.changed, [ALEX]);
  assert.ok(Date.now() - from < 1500);
  // Missed while nobody watched: said at once.
  assert.deepEqual((await ask("POST", "/v1/watch", { players: [ALEX, STEVE], since: rev })).body.changed.sort(), [ALEX, STEVE].sort());
  // The same outfit again is no change.
  const now = (await ask("POST", "/v1/worn", { players: [ALEX] })).body.rev;
  await ask("PUT", "/v1/equipped", { slot: "hat", item: "hat_a" }, alex);
  assert.equal((await ask("POST", "/v1/worn", { players: [ALEX] })).body.rev, now);
  // New content: every watch hears that there is some.
  const next = ask("POST", "/v1/watch", { players: [ALEX], since: now });
  await new Promise((done) => setTimeout(done, 50));
  release("watch", 2, HATS.slice(1));
  await content.look();
  assert.deepEqual((await next).body, { rev: now, changed: [], content: 2 });
  // Alex's hat isn't out any more: named still, with no file.
  assert.deepEqual((await ask("POST", "/v1/worn", { players: [ALEX] })).body.players, { [ALEX]: [{ id: "hat_a", hash: "0" }] });
  assert.equal((await ask("PUT", "/v1/equipped", { slot: "hat", item: "hat_a" }, alex)).status, 409);
  // A game that is closed leaves no watch behind.
  const leaving = new AbortController();
  const left = fetch(`${base}/v1/watch`, { method: "POST", body: JSON.stringify({ players: [ALEX], since: now }), signal: leaving.signal }).catch(() => null);
  const until = async (watching: number) => {
    for (let n = 0; cosmetics.watching !== watching; n++) {
      assert.ok(n < 200);
      await new Promise((done) => setTimeout(done, 10));
    }
  };
  await until(1);
  leaving.abort();
  await left;
  await until(0);
});

test("only content that Koala signed, and no older list, is taken", async () => {
  const place = release("signed", 5, HATS);
  const content = new Content(place, KEY, "test");
  await content.look();
  assert.equal(content.revision, 5);
  release("signed", 4, []);
  await content.look();
  assert.match(content.problem ?? "", /older/);
  assert.equal(content.cosmetics.size, 4);
  const stranger = new Content(place, generateKeyPairSync("ed25519").publicKey.export({ format: "der", type: "spki" }).subarray(12).toString("base64"), "test");
  await stranger.look();
  assert.equal(stranger.revision, 0);
  await new Content(place, KEY).look();
  // Withdrawn, over, not yet there, and for a newer format.
  const now = Date.now() / 1000;
  release("signed", 6, HATS, (list) => {
    list.withdrawn = [list.files[0].sha256];
    list.files[1].until = now - 1;
    list.files[2].from = now + 100;
  });
  await content.look();
  assert.deepEqual(HATS.map((h) => !!content.item(h.id)), [false, false, false, true]);
  // The catalogue's own file is damaged: what is known stays, and it is tried again.
  const { sha256 } = (() => {
    let file: any;
    release("signed", 7, HATS.slice(0, 1), (list) => (file = list.files.at(-1)));
    return file;
  })();
  writeFileSync(join(place, "objects", sha256), "{}");
  await content.look();
  assert.deepEqual([content.revision, HATS.filter((h) => content.item(h.id)).length], [6, 1]);
  release("signed", 7, HATS.slice(0, 1));
  await content.look();
  assert.deepEqual([content.revision, content.cosmetics.size, content.problem], [7, 1, null]);
});

test("content comes from a web server too, and only when it changed", async () => {
  const { base, content } = await service("web");
  let asked = 0;
  const front = createServer(async (req, res) => {
    asked++;
    const from = await fetch(base + "/content" + req.url, { headers: { "If-None-Match": req.headers["if-none-match"] ?? "" } });
    res.writeHead(from.status, { ETag: from.headers.get("etag") ?? "" }).end(Buffer.from(await from.arrayBuffer()));
  });
  await new Promise<void>((done) => front.listen(0, "127.0.0.1", done));
  closing.push(() => (front.close(), front.closeAllConnections()));
  const far = new Content(`http://127.0.0.1:${(front.address() as AddressInfo).port}/`, KEY, "test");
  await far.look();
  assert.deepEqual([far.revision, asked], [1, 2]);
  await far.look();
  assert.deepEqual([far.revision, asked], [1, 3]);
  assert.equal((await fetch(`${base}/content/objects/${content.item("hat_a")}`)).status, 200);
  assert.equal((await fetch(`${base}/v1/items/hat_a?hash=${content.item("hat_a")}`)).status, 200);
  assert.equal((await fetch(`${base}/v1/items/hat_a?hash=${"0".repeat(64)}`)).status, 404);
  assert.equal((await fetch(`${base}/content/..%2f..%2fpackage.json`)).status, 404);
  assert.equal((await fetch(`${base}/v1/catalogue`)).status, 200);
});

test("a made-up player needs the key", async () => {
  const { base } = await service("dev");
  assert.equal((await fetch(`${base}/v1/dev/session`, { method: "POST", body: '{"name":"Alex"}' })).status, 403);
  const plain = makeServer();
  await new Promise<void>((done) => plain.listen(0, "127.0.0.1", done));
  closing.push(() => (plain.close(), plain.closeAllConnections()));
  const live = `http://127.0.0.1:${(plain.address() as AddressInfo).port}`;
  for (const path of ["/v1/dev/session", "/v1/me", "/v1/equipped", "/v1/watch", "/content/content.index"]) {
    assert.equal((await fetch(live + path, { method: "POST", body: "{}", headers: { "X-Koala-Dev-Key": "k" } })).status, 404, path);
  }
  onSignIn(() => {});
});
