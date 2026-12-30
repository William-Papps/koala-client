// Run with: node --test api/koala-admin-app.test.ts
import assert from "node:assert/strict";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { after, test } from "node:test";
import { ALEX, BUDDY, HATS, KEY, SOLD, STEVE, folder, release, service } from "./fixtures.ts";
import { makeApp } from "./koala-admin-app.ts";
import { koalaAdmin } from "./koala-admin.ts";

const open: { close(): void; closeAllConnections(): void }[] = [];
after(() => open.forEach((s) => (s.close(), s.closeAllConnections())));

async function app(name: string, onAlone?: () => void) {
  const data = join(folder, name);
  const s = await service(name, data);
  release(name, 2, [...HATS, BUDDY], () => {}, [SOLD]);
  await s.content.look();
  const env = { KOALA_CONTENT: s.place, KOALA_CONTENT_KEY: KEY, KOALA_CONTENT_CHANNEL: "test", KOALA_API_DATA: data, KOALA_DEV_PLAYERS: "Alex,Steve" };
  const { server, word } = makeApp((list, environment) => koalaAdmin(["--env", environment, "--operator", "tester", ...list], env), onAlone);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  open.push(server);
  const { port } = server.address() as AddressInfo;
  /** With node:http, since fetch doesn't let a test say another Host. */
  const raw = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    new Promise<{ status: number; body: any; headers: any }>((done, fail) => {
      const r = request({ host: "127.0.0.1", port, method, path, headers: { "X-Koala-Admin": word, ...headers } }, async (res) => {
        let text = "";
        for await (const part of res) text += part;
        done({ status: res.statusCode!, headers: res.headers, body: String(res.headers["content-type"]).includes("json") ? JSON.parse(text) : text });
      }).on("error", fail);
      r.end(body === undefined ? undefined : JSON.stringify(body));
    });
  const ask = (what: string, body: object = {}) => raw("POST", `/do/${what}`, { env: "development", ...body });
  return { ...s, port, word, raw, ask };
}

test("a change is shown first, then done once", async () => {
  const a = await app("app-change");
  const tried = await a.ask("try", { what: "give", player: "Alex", amount: "5000", reason: "a prize" });
  assert.equal(tried.status, 200);
  assert.deepEqual([tried.body.data.name, tried.body.data.transaction.balance], ["Alex", 5000]);
  assert.equal(a.wallet.balance(ALEX), 0);
  // Two quick clicks.
  const both = await Promise.all([a.ask("do", { ticket: tried.body.ticket }), a.ask("do", { ticket: tried.body.ticket })]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 400]);
  assert.equal(a.wallet.balance(ALEX), 5000);
  // The same again soon is asked about, and done when it is meant.
  const again = await a.ask("try", { what: "give", player: ALEX, amount: "5000", reason: "a prize" });
  assert.deepEqual([again.status, again.body.again], [400, true]);
  const meant = await a.ask("try", { what: "give", player: ALEX, amount: "5000", reason: "a prize", again: true });
  await a.ask("do", { ticket: meant.body.ticket });
  assert.equal(a.wallet.balance(ALEX), 10_000);
  const [line] = a.wallet.lines(ALEX);
  assert.deepEqual([line.who, line.reason], ["admin tester", "a prize"]);
  const undo = await a.ask("try", { what: "undo", id: line.id, reason: "a mistake" });
  await a.ask("do", { ticket: undo.body.ticket });
  assert.equal(a.wallet.balance(ALEX), 5000);
});

test("cosmetics, the beta reward and the store", async () => {
  const a = await app("app-items");
  const change = async (body: object) => {
    const tried = await a.ask("try", { reason: "a test", ...body });
    assert.equal(tried.status, 200, JSON.stringify(tried.body));
    const done = await a.ask("do", { ticket: tried.body.ticket });
    assert.equal(done.status, 200, JSON.stringify(done.body));
  };
  await change({ what: "giveItem", player: "Steve", item: "koala_buddy" });
  assert.deepEqual(a.ownership.owned(STEVE), ["koala_buddy"]);
  await change({ what: "takeItem", player: STEVE, item: "koala_buddy" });
  assert.deepEqual(a.ownership.owned(STEVE), []);
  await change({ what: "allowBeta", player: STEVE });
  assert.equal((await a.ask("player", { player: "Steve" })).body.beta, "waiting");
  await change({ what: "stopBeta", player: STEVE });
  await change({ what: "sell", item: "koala_buddy" });
  assert.equal((await a.ask("store")).body.products.find((p: any) => p.product === "koala_buddy").onSale, true);
  assert.equal((await a.ask("try", { what: "sell", item: "koala_buddy", reason: "a test" })).body.nothing, true);
  await change({ what: "stopSelling", item: "koala_buddy" });
  assert.deepEqual((await a.ask("players")).body.players.map((p: any) => p.name), ["Steve"]);
  assert.equal((await a.ask("activity")).body.log.length, 8);
  assert.match((await a.ask("books")).body.text, /wallets/);
});

test("the beta's Koala Buddy is given for a ticket, shown first, and taken back after a mistake", async () => {
  const a = await app("app-award");
  const code = a.shop.rewards.code("beta", ALEX);
  const body = { what: "award", player: "Alex", discord: "123456789012345678", ticket: "claim-0001", code, reason: "Ticket claim-0001" };
  assert.equal((await a.ask("try", { ...body, code: "KOALA-0000-0000" })).status, 400);
  const tried = await a.ask("try", body);
  assert.deepEqual([tried.status, a.ownership.owned(ALEX)], [200, []]);
  await a.ask("do", { ticket: tried.body.ticket });
  assert.deepEqual(a.ownership.owned(ALEX), ["koala_buddy"]);
  assert.equal((await a.ask("player", { player: "Alex" })).body.claims[0].ticket, "claim-0001");
  const undo = await a.ask("try", { what: "unaward", player: ALEX, reason: "the wrong player" });
  await a.ask("do", { ticket: undo.body.ticket });
  assert.deepEqual(a.ownership.owned(ALEX), []);
  // Which players it means is always said; the test data never passes for the real one.
  assert.equal((await a.ask("players", { env: "somewhere" })).status, 400);
  assert.equal((await a.ask("players", { env: "production" })).status, 400);
});

test("only its own window can use it", async () => {
  const a = await app("app-door");
  const give = { env: "development", what: "give", player: "Alex", amount: "5", reason: "a test" };
  for (const headers of [{ "X-Koala-Admin": "" }, { "X-Koala-Admin": "x".repeat(a.word.length) }, { Host: "evil.example" }, { Host: `localhost:${a.port}` }, { Origin: "https://evil.example" }, { Origin: "null" }])
    assert.equal((await a.raw("POST", "/do/try", give, headers as any)).status, 403, JSON.stringify(headers));
  assert.equal((await a.raw("GET", "/", undefined, { Host: "evil.example" })).status, 403);
  // The page itself has no secret in it, and nothing else of the folder is given out.
  const page = await a.raw("GET", "/", undefined, { "X-Koala-Admin": "" });
  assert.equal(page.status, 200);
  assert.ok(!page.body.includes(a.word));
  assert.match(page.headers["content-security-policy"], /default-src 'none'/);
  for (const path of ["/koala-admin.ts", "/deploy/admin.local", "/../deploy/admin.local", "/constructor", "/do/constructor"]) assert.notEqual((await a.raw("GET", path)).status, 200, path);
});

test("what is typed is never an option or another command", async () => {
  const a = await app("app-words");
  for (const body of [
    { what: "give", player: "--yes", amount: "5", reason: "a test" },
    { what: "give", player: "Alex", amount: "-5", reason: "a test" },
    { what: "give", player: "Alex", amount: "5", reason: "--operator" },
    { what: "give", player: ["Alex"], amount: "5", reason: "a test" },
    { what: "give", player: "Alex", amount: "5" },
    { what: "constructor", player: "Alex", reason: "a test" },
    { what: "undo", id: "nothing", reason: "a test" },
  ]) assert.equal((await a.ask("try", body)).status, 400, JSON.stringify(body));
  assert.equal((await a.ask("do", { ticket: "made up" })).status, 400);
  assert.equal((await a.ask("player", { player: "--env" })).status, 400);
  assert.equal(a.wallet.balance(ALEX), 0);
});

test("it ends when its last window is closed, not at a reload", async () => {
  let alone = 0;
  const a = await app("app-end", () => alone++);
  const window = () => new Promise<() => void>((done) => {
    const r = request({ host: "127.0.0.1", port: a.port, method: "POST", path: "/do/open", headers: { "X-Koala-Admin": a.word } }, (res) => (res.on("error", () => {}).resume(), done(() => r.destroy())));
    r.on("error", () => {}).end();
  });
  const first = await window();
  first();
  await new Promise((r) => setTimeout(r, 500));
  const second = await window();
  await new Promise((r) => setTimeout(r, 3200));
  assert.equal(alone, 0);
  second();
  await new Promise((r) => setTimeout(r, 3400));
  assert.equal(alone, 1);
});
