// Run with: node --test api/ownership.test.ts
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { finish, onSignIn, start } from "../website/lib/presence.ts";
import { admin } from "./admin.ts";
import { backUp, check, copies, restore } from "./backup.ts";
import { Database, FILE } from "./database.ts";
import { Disputes } from "./disputes.ts";
import { ALEX, KEY, STEVE, folder, service } from "./fixtures.ts";

const order = { source: "shop", ref: "T1", uuid: ALEX, product: "bundle", amount: 499, currency: "AUD" };
const wear = { slot: "hat", item: "hat_a" };

/** Signs in the way the game does, with Mojang's answer made up. */
async function mojang(uuid: string, name: string): Promise<string> {
  const real = globalThis.fetch;
  try {
    const { server_id } = await start().json();
    globalThis.fetch = async () => Response.json({ id: uuid, name });
    const answer = await finish(new Request("http://x/", { method: "POST", body: JSON.stringify({ server_id, name }) }));
    return (await answer.json()).session;
  } finally {
    globalThis.fetch = real;
  }
}

test("another account is another inventory at once, and the first one's is still there", async () => {
  const { ownership, ask } = await service("switch");
  ownership.grant(ALEX, "hat_a");
  ownership.grant(STEVE, "hat_a");
  ownership.grant(STEVE, "hat_b");
  const owned = async (session: string) => (await ask("GET", "/v1/me", undefined, session)).body.owned;
  // One computer, one account after the other, as a launcher does it.
  assert.deepEqual(await owned(await mojang(ALEX, "Alex")), ["hat_a"]);
  const steve = await mojang(STEVE, "Steve");
  assert.deepEqual(await owned(steve), ["hat_a", "hat_b"]);
  assert.deepEqual((await ask("PUT", "/v1/equipped", { slot: "hat", item: "hat_b" }, steve)).body.equipped, { hat: "hat_b" });
  const alex = await mojang(ALEX, "Alex");
  assert.deepEqual((await ask("GET", "/v1/me", undefined, alex)).body.equipped, {});
  // Alex can't use what only Steve has.
  assert.equal((await ask("PUT", "/v1/equipped", { slot: "hat", item: "hat_b" }, alex)).status, 403);
});

test("a sign-in says whose it is, and sessions of two accounts never mix", async () => {
  const { ownership, ask } = await service("sessions");
  ownership.grant(ALEX, "hat_a");
  ownership.grant(STEVE, "hat_b");
  const real = globalThis.fetch;
  const { server_id } = await start().json();
  globalThis.fetch = async () => Response.json({ id: ALEX, name: "Alexandra" });
  const answer = await (await finish(new Request("http://x/", { method: "POST", body: JSON.stringify({ server_id, name: "Alex" }) }))).json();
  globalThis.fetch = real;
  assert.deepEqual([answer.uuid, answer.name], [ALEX, "Alexandra"]);
  // Quickly to and fro, with requests of both under way at once.
  const [alex, steve] = [answer.session, await mojang(STEVE, "Steve")];
  const seen = await Promise.all(Array.from({ length: 40 }, (_, n) => ask("GET", "/v1/me", undefined, n % 2 ? steve : alex)));
  seen.forEach(({ body }, n) => assert.deepEqual([body.uuid, body.owned], n % 2 ? [STEVE, ["hat_b"]] : [ALEX, ["hat_a"]]));
  // A sign-in that fails leaves the other account's session as it was.
  globalThis.fetch = async () => new Response(null, { status: 204 });
  const refused = await finish(new Request("http://x/", { method: "POST", body: JSON.stringify({ server_id: (await start().json()).server_id, name: "Steve" }) }));
  globalThis.fetch = real;
  assert.equal(refused.status, 401);
  assert.equal((await ask("GET", "/v1/me", undefined, alex)).body.uuid, ALEX);
});

test("a new name keeps everything, and the old name's next owner gets nothing", async () => {
  const { ownership, ask } = await service("rename");
  onSignIn((uuid, name) => ownership.signedIn(uuid, name));
  ownership.grant(ALEX, "hat_a", "test", "Alex");
  await ask("PUT", "/v1/equipped", wear, await mojang(ALEX, "Alex"));
  const renamed = (await ask("GET", "/v1/me", undefined, await mojang(ALEX, "Alexandra"))).body;
  assert.deepEqual([renamed.uuid, renamed.name, renamed.owned, renamed.equipped], [ALEX, "Alexandra", ["hat_a"], { hat: "hat_a" }]);
  assert.deepEqual((await ask("POST", "/v1/worn", { players: [ALEX] })).body.names, { [ALEX]: "Alexandra" });
  const taker = await mojang(STEVE, "Alex");
  assert.deepEqual((await ask("GET", "/v1/me", undefined, taker)).body.owned, []);
  assert.equal((await ask("PUT", "/v1/equipped", wear, taker)).status, 403);
  onSignIn(() => {});
});

test("nothing is owned twice, however often it is given", async () => {
  const { ownership, db } = await service("twice");
  assert.deepEqual([ownership.grant(ALEX, "hat_a"), ownership.grant(ALEX, "hat_a")], [true, false]);
  assert.deepEqual(ownership.missing(ALEX, "bundle"), ["wings_a"]);
  assert.equal(ownership.fulfil(order), "given");
  assert.equal(ownership.fulfil(order), "repeated");
  assert.equal(db.all("SELECT * FROM owned WHERE uuid = ?", ALEX).length, 2);
  // Paid once more for what they have: said, so that the shop pays it back.
  assert.deepEqual(ownership.missing(ALEX, "bundle"), []);
  assert.equal(ownership.fulfil({ ...order, ref: "T2" }), "duplicate");
  assert.deepEqual(ownership.purchases(ALEX).map((p) => p.state), ["duplicate", "paid"]);
  assert.equal(new Disputes(db, ownership).settle("shop", "T2", "refund"), true);
  assert.deepEqual(ownership.owned(ALEX), ["hat_a", "wings_a"]);
  // Steve can own the same.
  assert.equal(ownership.grant(STEVE, "hat_a"), true);
  // The data itself refuses a second line, and a move.
  assert.throws(() => db.run("INSERT INTO owned VALUES (?, 'hat_a', 1)", ALEX), /UNIQUE/);
  assert.throws(() => db.run("UPDATE owned SET uuid = ? WHERE uuid = ? AND cosmetic = 'wings_a'", STEVE, ALEX), /never moves/);
  assert.throws(() => db.run("UPDATE reasons SET uuid = ? WHERE uuid = ?", STEVE, ALEX), /never moves/);
  assert.throws(() => db.run("INSERT INTO equipped VALUES (?, 'wings', 'wings_a')", STEVE), /FOREIGN KEY/);
  assert.throws(() => db.run("INSERT INTO players (uuid) VALUES ('Alex')"), /CHECK/);
});

test("a refund takes only its own order back", async () => {
  const { ownership, cosmetics, db } = await service("refund");
  ownership.fulfil(order);
  ownership.grant(ALEX, "hat_a");
  cosmetics.equip(ALEX, "wings", "wings_a");
  cosmetics.equip(ALEX, "hat", "hat_a");
  assert.equal(ownership.revoke(ALEX, "wings_a"), false);
  assert.deepEqual([new Disputes(db, ownership).settle("shop", "T1", "refund"), new Disputes(db, ownership).settle("shop", "T1", "refund")], [true, false]);
  // The hat was granted too.
  assert.deepEqual([cosmetics.me(ALEX).owned, cosmetics.me(ALEX).equipped], [["hat_a"], { hat: "hat_a" }]);
  assert.equal(ownership.fulfil(order), "repeated");
  assert.deepEqual(ownership.owned(ALEX), ["hat_a"]);
  assert.deepEqual(ownership.history(ALEX).map((l) => l.what), ["order", "grant", "refund"]);
});

test("a present is the recipient's for good", async () => {
  const { ownership, db } = await service("present");
  const present = { ...order, giver: STEVE };
  assert.equal(ownership.fulfil(present), "given");
  assert.deepEqual([ownership.owned(ALEX), ownership.owned(STEVE)], [["hat_a", "wings_a"], []]);
  // The giver sees what they paid, the recipient doesn't.
  assert.deepEqual([ownership.purchases(ALEX).length, ownership.purchases(STEVE).length], [0, 1]);
  assert.equal(new Disputes(db, ownership).settle("shop", "T1", "refund"), true);
  assert.deepEqual(ownership.owned(ALEX), ["hat_a", "wings_a"]);
  assert.equal(ownership.purchases(STEVE)[0].state, "refunded");
  assert.equal(ownership.fulfil({ ...present, ref: "T2" }), "duplicate");
  for (const giver of [ALEX, "Steve", ""]) assert.throws(() => ownership.fulfil({ ...present, ref: "T3", giver }), /bad giver/);
});

test("a bad order gives nothing, and a wallet can undo with it", async () => {
  const { ownership, db } = await service("orders");
  ownership.fulfil(order);
  // The same number for somebody or something else is no repetition.
  assert.throws(() => ownership.fulfil({ ...order, uuid: STEVE }), /another order/);
  assert.throws(() => ownership.fulfil({ ...order, giver: STEVE }), /another order/);
  for (const bad of [{ ref: "" }, { source: "" }, { source: "grant" }, { amount: -1 }, { amount: 0.5 }, { product: "nothing" }, { uuid: "Steve" }]) {
    assert.throws(() => ownership.fulfil({ ...order, uuid: STEVE, ref: "T9", ...bad }));
  }
  assert.throws(() => ownership.grant(STEVE, "nothing"));
  assert.throws(() => ownership.grant("not a uuid", "hat_a"));
  // What a wallet will do: too few Credits, so nothing of it happened.
  assert.throws(() =>
    db.whole(() => {
      assert.equal(ownership.fulfil({ ...order, uuid: STEVE, ref: "T4" }), "given");
      throw new Error("too few Credits");
    }),
  );
  assert.deepEqual([ownership.owned(STEVE), ownership.purchases(STEVE), db.all("SELECT * FROM players WHERE uuid = ?", STEVE)], [[], [], []]);
});

test("no request gives, takes or moves anything", async () => {
  const { ownership, ask } = await service("strangers");
  ownership.grant(ALEX, "hat_a");
  const steve = await mojang(STEVE, "Steve");
  const forged = steve.replace(STEVE, ALEX);
  for (const session of [undefined, "", "x", forged, steve]) {
    for (const path of ["/v1/grant", "/v1/owned", "/v1/orders", "/v1/gift", "/v1/transfer", "/v1/admin", "/v1/me"]) {
      for (const method of ["POST", "PUT", "DELETE", "PATCH"]) {
        const { status } = await ask(method, path, { uuid: STEVE, from: ALEX, to: STEVE, cosmetic: "hat_a", owned: ["hat_a"] }, session);
        // The store has orders: this one is of nobody who signed in, or isn't one.
        const expected = path === "/v1/orders" && method === "POST" ? [400, 401] : [404, 405];
        assert.ok(expected.includes(status), `${method} ${path}: ${status}`);
      }
    }
  }
  assert.equal((await ask("GET", "/v1/me", undefined, forged)).status, 401);
  // Naming another account in the request doesn't help.
  assert.equal((await ask("GET", `/v1/me?uuid=${ALEX}`, undefined, steve)).body.uuid, STEVE);
  assert.equal((await ask("PUT", "/v1/equipped", { ...wear, uuid: ALEX, owned: ["hat_a"] }, steve)).status, 403);
  assert.deepEqual([ownership.owned(ALEX), ownership.owned(STEVE)], [["hat_a"], []]);
});

test("it is all there after a restart, and the administrator's command works beside it", async () => {
  const data = join(folder, "data");
  const first = await service("restart", data);
  const env = { KOALA_CONTENT: first.place, KOALA_CONTENT_KEY: KEY, KOALA_CONTENT_CHANNEL: "test", KOALA_API_DATA: data };
  assert.equal(await admin(["grant", "Alex", "hat_a", "--dev"], env), "Given.");
  assert.equal(await admin(["grant", ALEX, "hat_a"], env), "They had it already.");
  // A name is no account.
  await assert.rejects(admin(["grant", "Alex", "hat_a"], env), /no UUID/);
  await assert.rejects(admin(["grant", ALEX, "nothing"], env));
  await first.ask("PUT", "/v1/equipped", wear, await first.signIn("Alex"));
  const { rev } = (await first.ask("POST", "/v1/worn", { players: [ALEX] })).body;
  const watch = first.ask("POST", "/v1/watch", { players: [ALEX], since: rev });
  await admin(["revoke", ALEX, "hat_a"], env);
  assert.deepEqual((await watch).body.changed, [ALEX]);
  await admin(["grant", ALEX, "hat_b"], env);
  first.stop();

  const again = await service("restart", data);
  const alex = await again.signIn("Alex");
  assert.deepEqual((await again.ask("GET", "/v1/me", undefined, alex)).body.owned, ["hat_b"]);
  assert.ok(again.cosmetics.rev() > rev);
  again.stop();
});

test("a copy is checked, comes back whole, and a bad one changes nothing", async () => {
  const data = join(folder, "copies");
  const live = await service("copies", data);
  const env = { KOALA_CONTENT: live.place, KOALA_CONTENT_KEY: KEY, KOALA_CONTENT_CHANNEL: "test", KOALA_API_DATA: data };
  live.ownership.fulfil({ ...order, giver: STEVE, name: "Alex" });
  live.cosmetics.equip(ALEX, "hat", "hat_a");
  const before = live.cosmetics.me(ALEX);
  const saved = join(folder, "elsewhere.db");
  writeFileSync(saved, await admin(["send"], env));
  assert.equal(await admin(["check", saved], {}), "In order: 1 players, 2 owned cosmetics, 1 orders");
  // Afterwards somebody loses everything.
  live.db.whole(() => {
    for (const table of ["equipped", "reasons", "owned", "orders", "players"]) live.db.run(`DELETE FROM ${table}`);
  });
  assert.throws(() => restore(saved, data), /still runs/);
  live.stop();

  // A damaged copy, half a copy, something else.
  const bytes = readFileSync(saved);
  const damaged = Buffer.from(bytes);
  damaged.fill(0x5a, 4096, 12288);
  for (const bad of [damaged, bytes.subarray(0, bytes.length / 2), Buffer.from("no data"), Buffer.alloc(0)]) {
    writeFileSync(join(folder, "bad.db"), bad);
    assert.throws(() => restore(join(folder, "bad.db"), data));
  }
  assert.throws(() => restore(join(folder, "nothing.db"), data));
  assert.equal(check(join(data, FILE)).players, 0);

  assert.match(String(await admin(["restore", saved], env)), /^Restored: 1 players, 2 owned/);
  const back = await service("copies", data);
  assert.deepEqual(back.cosmetics.me(ALEX), before);
  assert.deepEqual(back.ownership.purchases(STEVE).length, 1);
  // Games that saw a later change still hear of the next one.
  const { rev } = (await back.ask("POST", "/v1/worn", { players: [ALEX] })).body;
  assert.ok(rev > 1_000_000_000);
  back.cosmetics.equip(ALEX, "hat", null);
  assert.equal(back.cosmetics.rev(), rev + 1);
  back.stop();
  assert.equal(readdirSync(data).filter((f) => f.startsWith("before-restore-")).length, 1);
  assert.deepEqual(readdirSync(data).filter((f) => f.endsWith(".new")), []);

  // Live data that can't be read any more is put aside, not in the way.
  writeFileSync(join(data, FILE), "rubbish");
  restore(saved, data);
  assert.equal(check(join(data, FILE)).owned, 2);

  for (let day = 1; day < 20; day++) backUp(data, new Date(Date.UTC(2030, 0, day)));
  assert.equal(copies(data).length, 7);
  assert.throws(() => backUp(data, new Date(), () => 1000), /too little space/);
  assert.equal(copies(data).length, 7);
  assert.match(copies(data).at(-1) ?? "", /2030-01-19/);
});

test("data of another form is left alone", () => {
  const make = (name: string, sql: string) => {
    const place = join(folder, name);
    mkdirSync(place);
    const db = new DatabaseSync(join(place, FILE));
    db.exec(sql);
    db.close();
    return place;
  };
  assert.throws(() => new Database(make("newer", "PRAGMA user_version = 99")), /form 99/);
  assert.throws(() => new Database(make("trial", "CREATE TABLE owned (source TEXT)")), /trial/);
});
