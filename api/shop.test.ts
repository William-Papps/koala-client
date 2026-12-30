// Run with: node --test api/shop.test.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { finish, onSignIn, start } from "../website/lib/presence.ts";
import { backUp, check, restore } from "./backup.ts";
import { Database, FILE, MOST } from "./database.ts";
import { ALEX, BUDDY, LEFT, HATS, SOLD, STEVE, folder, release, service } from "./fixtures.ts";
import { Names, skinOf } from "./names.ts";
import { priceOf } from "./shop.ts";
import { Wallet } from "./wallet.ts";

const ITEMS = [...HATS, BUDDY, LEFT];
type Product = Omit<typeof SOLD, "price"> & Record<string, unknown>;

/** A service that sells Koala Buddy, and Alex with 100,000 Leaves. */
async function shop(name: string, data: string | null = null, product: Partial<Product> = {}) {
  const s = await service(name, data);
  const put = async (revision: number, change: Partial<Product> = {}, flags?: Record<string, boolean>, edit: (list: any) => void = () => {}) => {
    release(name, revision, ITEMS, edit, [{ ...SOLD, ...product, ...change }], flags);
    await s.content.look();
  };
  await put(2);
  await s.shop.setOpen("koala_buddy", true, "test", "ready");
  if (!s.wallet.lines(ALEX).length) s.wallet.add({ uuid: ALEX, delta: 100_000, kind: "grant", who: "test", reason: "a test" });
  const [alex, steve] = [await s.signIn("Alex"), await s.signIn("Steve")];
  const order = (session: string, account: string, more: object = {}) => s.ask("POST", "/v1/orders", { key: randomUUID(), account, product: "koala_buddy", price: 1000, ...more }, session);
  const find = (session: string, player: string) => s.ask("POST", "/v1/gifts/recipient", { name: player, product: "koala_buddy" }, session);
  const me = async (session: string) => (await s.ask("GET", "/v1/me", undefined, session)).body;
  const right = () => assert.deepEqual(s.wallet.reconcile(), []);
  return { ...s, put, alex, steve, order, find, me, right };
}
const refused = (answer: { status: number; body: any }) => [answer.status, answer.body.code];

test("grant, buy, give, refuse a second gift, wear, restart, switch: the whole way with two accounts", async () => {
  const data = join(folder, "whole");
  const s = await shop("whole", data);
  // 1. 100,000 Leaves for Alex.
  assert.deepEqual([(await s.me(s.alex)).leaves, (await s.me(s.steve)).leaves], [100_000, 0]);
  // 2, 3. Koala Buddy for 1,000.
  const bought = await s.order(s.alex, ALEX);
  assert.deepEqual([bought.status, bought.body.order.balance, bought.body.me.leaves, bought.body.me.owned], [200, 99_000, 99_000, ["koala_buddy"]]);
  // 4, 5. Another one for Steve.
  const found = (await s.find(s.alex, "steve")).body;
  assert.deepEqual([found.player, found.price, found.balance], [{ uuid: STEVE, name: "Steve", skin: null }, 1000, 99_000]);
  const gift = await s.order(s.alex, ALEX, { gift: found.token });
  assert.deepEqual([gift.status, gift.body.me.leaves, gift.body.order.to], [200, 98_000, { uuid: STEVE, name: "Steve" }]);
  // 6. Each has their own.
  const steve = await s.me(s.steve);
  assert.deepEqual([steve.owned, steve.leaves, steve.purchases], [["koala_buddy"], 0, []]);
  assert.deepEqual(steve.notices.map((n: any) => [n.kind, n.name, n.from, n.cosmetics]), [["gift", "Koala Buddy", "Alex", ["koala_buddy"]]]);
  // 7. A second one is refused, and costs nothing.
  assert.deepEqual(refused(await s.find(s.alex, "Steve")), [409, "cannot_receive"]);
  assert.deepEqual(refused(await s.order(s.alex, ALEX, { gift: found.token })), [409, "cannot_receive"]);
  assert.deepEqual(refused(await s.order(s.alex, ALEX)), [409, "owned"]);
  assert.equal((await s.me(s.alex)).leaves, 98_000);
  // 8. On and off.
  const wear = (item: string | null) => s.ask("PUT", "/v1/equipped", { slot: "shoulder", item }, s.steve);
  assert.deepEqual((await wear("koala_buddy")).body.equipped, { shoulder: "koala_buddy" });
  assert.deepEqual((await wear(null)).body.equipped, {});
  await wear("koala_buddy");
  await s.ask("POST", "/v1/notices/seen", { ids: steve.notices.map((n: any) => n.id) }, s.steve);
  s.right();
  s.stop();

  // 9. After a restart it is all as it was.
  const again = await shop("whole", data);
  const after = await again.me(again.steve);
  assert.deepEqual([after.owned, after.equipped, after.notices], [["koala_buddy"], { shoulder: "koala_buddy" }, []]);
  assert.equal((await again.me(again.alex)).leaves, 98_000);
  // 10. To and fro on one computer: each answer is the account's own.
  for (let n = 0; n < 6; n++) {
    const [session, uuid, leaves] = n % 2 ? [again.steve, STEVE, 0] : [again.alex, ALEX, 98_000];
    const [me, history] = [await again.me(session), (await again.ask("GET", "/v1/history", undefined, session)).body];
    assert.deepEqual([me.uuid, me.leaves, history.account, history.leaves, history.lines.length], [uuid, leaves, uuid, leaves, n % 2 ? 0 : 3]);
  }
  again.right();
  again.stop();
});

test("the history says what happened, without an administrator's reasons or a gift's price", async () => {
  const s = await shop("history");
  await s.order(s.alex, ALEX, { gift: (await s.find(s.alex, "Steve")).body.token });
  const alex = (await s.ask("GET", "/v1/history", undefined, s.alex)).body;
  assert.deepEqual(alex.lines.map((l: any) => [l.kind, l.delta, l.balance, l.product, l.to]), [["gift", -1000, 99_000, "Koala Buddy", "Steve"], ["grant", 100_000, 100_000, null, null]]);
  const steve = (await s.ask("GET", "/v1/history", undefined, s.steve)).body;
  assert.deepEqual([steve.lines, steve.received.map((r: any) => [r.product, r.from])], [[], [["Koala Buddy", "Alex"]]]);
  assert.ok(!JSON.stringify([alex, steve]).includes("a test") && !JSON.stringify(steve).includes("1000"));
});

test("anybody sees what is for sale; everything of an account needs its session", async () => {
  const s = await shop("signed-out");
  assert.deepEqual((await s.ask("GET", "/v1/store")).body, { currency: "LEAVES", sale: { koala_buddy: { price: 1000, was: 1000, giftable: true } } });
  for (const [method, path] of [["GET", "/v1/me"], ["GET", "/v1/history"], ["POST", "/v1/orders"], ["POST", "/v1/gifts/recipient"], ["POST", "/v1/rewards/claim"], ["POST", "/v1/notices/seen"], ["PUT", "/v1/equipped"]]) {
    for (const session of [undefined, "x", s.steve.replace(STEVE, ALEX)]) assert.equal((await s.ask(method, path, method === "GET" ? undefined : {}, session)).status, 401, path);
  }
});

test("one account can't spend another's Leaves, and a switch in the middle pays nothing", async () => {
  const s = await shop("switch");
  // The confirmation was Alex's; by now Steve is signed in.
  assert.deepEqual(refused(await s.order(s.steve, ALEX)), [409, "wrong_account"]);
  assert.deepEqual(refused(await s.order(s.steve, STEVE)), [409, "insufficient"]);
  // A recipient that was shown to Alex is no recipient for Steve.
  s.wallet.add({ uuid: STEVE, delta: 5000, kind: "grant", who: "test" });
  const { token } = (await s.find(s.alex, "Efe")).body;
  assert.deepEqual(refused(await s.order(s.steve, STEVE, { gift: token })), [409, "gift_expired"]);
  assert.deepEqual([(await s.me(s.alex)).leaves, (await s.me(s.steve)).leaves, (await s.me(s.steve)).owned], [100_000, 5000, []]);
  s.right();
});

test("the same request again is one purchase, whatever happened to the first answer", async () => {
  const data = join(folder, "again");
  const s = await shop("again", data);
  const key = randomUUID();
  const ten = await Promise.all(Array.from({ length: 10 }, () => s.order(s.alex, ALEX, { key })));
  assert.deepEqual([...new Set(ten.map((a) => a.body.order.id))].length, 1);
  assert.equal(ten.filter((a) => !a.body.repeated).length, 1);
  assert.deepEqual(refused(await s.order(s.alex, ALEX, { key, price: 999 })), [409, "key_reused"]);
  // Somebody else's key is their own.
  assert.deepEqual(refused(await s.order(s.steve, STEVE, { key })), [409, "insufficient"]);
  const found = (await s.find(s.alex, "Steve")).body;
  const gift = { key: randomUUID(), gift: found.token };
  await s.order(s.alex, ALEX, gift);
  s.stop();
  // The answer never came, the service restarted, the price rose and it isn't sold any more: still the first answer.
  const later = await shop("again", data, { price: { LEAVES: 5000 } } as Partial<Product>);
  await later.shop.setOpen("koala_buddy", false, "test", "over");
  for (const more of [{ key }, gift]) {
    const answer = await later.order(later.alex, ALEX, more);
    assert.deepEqual([answer.status, answer.body.repeated, answer.body.me.leaves], [200, true, 98_000]);
  }
  later.right();
  later.stop();
});

test("many at once never spend more than there is, nor give anything twice", async () => {
  const s = await shop("rush");
  s.wallet.add({ uuid: STEVE, delta: 1500, kind: "grant", who: "test" });
  const own = await Promise.all(Array.from({ length: 20 }, () => s.order(s.steve, STEVE)));
  assert.deepEqual([own.filter((a) => a.status === 200).length, s.wallet.balance(STEVE)], [1, 500]);
  // Alex and Zuri both give to Efe while Efe buys it.
  const zuri = await s.signIn("Zuri");
  const efe = await s.signIn("Efe");
  const uuid = (await s.me(zuri)).uuid;
  const buyer = (await s.me(efe)).uuid;
  for (const u of [uuid, buyer]) s.wallet.add({ uuid: u, delta: 1000, kind: "grant", who: "test" });
  const [a, b] = [(await s.find(s.alex, "Efe")).body.token, (await s.find(zuri, "Efe")).body.token];
  const all = await Promise.all([s.order(zuri, uuid, { gift: b }), s.order(s.alex, ALEX, { gift: a }), s.order(efe, buyer), s.order(s.alex, ALEX, { gift: a })]);
  assert.equal(all.filter((x) => x.status === 200).length, 1);
  assert.equal(s.wallet.balance(ALEX) + s.wallet.balance(uuid) + s.wallet.balance(buyer), 101_000);
  assert.equal(s.db.all("SELECT 1 FROM owned WHERE uuid = ?", buyer).length, 1);
  s.right();
});

test("two programs on the same data don't overspend either", async () => {
  const data = join(folder, "two");
  const s = await shop("two", data);
  const other = new Database(data);
  const wallets = [s.wallet, new Wallet(other)];
  let paid = 0;
  for (let n = 0; n < 130; n++) {
    try {
      wallets[n % 2].add({ uuid: ALEX, delta: -1000, kind: "deduction", who: "test" });
      paid++;
    } catch {}
  }
  assert.deepEqual([paid, s.wallet.balance(ALEX)], [100, 0]);
  s.right();
  other.close();
  s.stop();
});

test("when a step fails, nothing of the purchase happened", async () => {
  const s = await shop("halfway");
  const found = (await s.find(s.alex, "Steve")).body;
  // Telling the recipient is the last step.
  s.db.run("CREATE TRIGGER broken BEFORE INSERT ON notices BEGIN SELECT RAISE(ABORT, 'broken'); END");
  const key = randomUUID();
  assert.equal((await s.order(s.alex, ALEX, { key, gift: found.token })).status, 500);
  assert.deepEqual([s.wallet.balance(ALEX), s.ownership.owned(STEVE), s.wallet.lines(ALEX).length, s.db.all("SELECT * FROM orders")], [100_000, [], 1, []]);
  s.db.run("DROP TRIGGER broken");
  assert.equal((await s.order(s.alex, ALEX, { key, gift: found.token })).status, 200);
  s.right();
});

test("a gift goes to the player that was shown, and to nobody else", async () => {
  const s = await shop("gifts");
  assert.deepEqual(refused(await s.find(s.alex, "Alex")), [409, "self_gift"]);
  assert.deepEqual(refused(await s.find(s.alex, "not a name")), [404, "no_such_player"]);
  const { token } = (await s.find(s.alex, "Steve")).body;
  const [efe] = [(await s.find(s.alex, "Efe")).body];
  for (const wrong of [token.replace(STEVE, efe.player.uuid), token.replace(".Steve.", ".Efe."), token.slice(0, -1), "x", token.replace(/\.(\d{13})\./, ".9999999999999.")]) {
    assert.deepEqual(refused(await s.order(s.alex, ALEX, { gift: wrong })), [409, "gift_expired"]);
  }
  // Steve is called something else by now: the gift is still for the account that was shown.
  s.ownership.known(STEVE, "Stefan");
  const given = (await s.order(s.alex, ALEX, { gift: token })).body;
  assert.equal(given.order.to.uuid, STEVE);
  // Whoever owns it can still give one away; ten names a minute are enough.
  assert.equal((await s.order(s.alex, ALEX)).status, 200);
  assert.equal((await s.order(s.alex, ALEX, { gift: efe.token })).status, 200);
  const many = await Promise.all(Array.from({ length: 12 }, () => s.find(s.alex, "Zuri")));
  assert.ok(many.some((a) => a.status === 429));
  await s.put(3, { giftable: false });
  assert.deepEqual(refused(await s.find(s.steve, "Zuri")), [409, "not_giftable"]);
  s.right();
});

test("somebody who never started Koala gets their gift at the first sign-in, under any name", async () => {
  const s = await shop("first");
  onSignIn((uuid, name) => s.ownership.signedIn(uuid, name));
  const real = globalThis.fetch;
  const uuid = "0123456789abcdef0123456789abcdef";
  const skin = "ab".repeat(32);
  const textures = Buffer.from(JSON.stringify({ textures: { SKIN: { url: `http://textures.minecraft.net/texture/${skin}` } } })).toString("base64");
  let asked = 0;
  let status = 200;
  let called = "Newcomer";
  globalThis.fetch = async (url, init) => {
    const to = String(url);
    if (to.startsWith("http://127.0.0.1")) return real(url, init);
    asked++;
    if (status !== 200) return new Response(null, { status });
    if (to.includes("/lookup/name/")) return Response.json({ id: uuid, name: "Newcomer" });
    if (to.includes("hasJoined")) return Response.json({ id: uuid, name: called });
    return Response.json({ id: uuid, name: "Newcomer", properties: [{ name: "textures", value: textures }] });
  };
  try {
    const found = (await s.find(s.alex, "newcomer")).body;
    assert.deepEqual(found.player, { uuid, name: "Newcomer", skin });
    await s.find(s.alex, "Newcomer");
    assert.equal(asked, 2);
    assert.equal((await s.order(s.alex, ALEX, { gift: found.token })).status, 200);
    called = "Renamed";
    const { server_id } = await start().json();
    const { session } = await (await finish(new Request("http://x/", { method: "POST", body: JSON.stringify({ server_id, name: "Renamed" }) }))).json();
    const me = await s.me(session);
    assert.deepEqual([me.uuid, me.name, me.owned, me.notices.length], [uuid, "Renamed", ["koala_buddy"], 1]);
    // Nobody by that name, and Mojang not answering, are different things.
    status = 404;
    assert.deepEqual(refused(await s.find(s.alex, "Nobody_1")), [404, "no_such_player"]);
    status = 429;
    assert.deepEqual(refused(await s.find(s.alex, "Nobody_2")), [503, "busy"]);
    asked = 0;
    assert.deepEqual(refused(await s.find(s.alex, "Nobody_3")), [503, "busy"]);
    assert.equal(asked, 0);
  } finally {
    globalThis.fetch = real;
    onSignIn(() => {});
  }
  assert.equal(skinOf({ properties: [{ name: "textures", value: Buffer.from('{"textures":{"SKIN":{"url":"http://evil.example/texture/aa"}}}').toString("base64") }] }), null);
  assert.equal((await new Names(["Alex"]).find("ALEX"))?.uuid, ALEX);
});

test("only what is really there is sold, at the price of this moment", async () => {
  const s = await shop("offers");
  const gone = [409, "unavailable"];
  const on = async () => Object.keys((await s.ask("GET", "/v1/store")).body.sale);
  await s.shop.setOpen("koala_buddy", false, "test", "a fault");
  assert.deepEqual([refused(await s.order(s.alex, ALEX)), await on()], [gone, []]);
  await s.shop.setOpen("koala_buddy", true, "test", "mended");
  assert.deepEqual(refused(await s.order(s.alex, ALEX, { price: 1 })), [409, "price_changed"]);
  assert.deepEqual(refused(await s.order(s.alex, ALEX, { product: "bundle" })), gone);
  assert.deepEqual(refused(await s.order(s.alex, ALEX, { product: "constructor" })), gone);
  let revision = 3;
  for (const change of [{ state: "coming_soon" }, { price: { AUD: 499 } }, { cosmetics: ["nothing"] }, { cosmetics: [] }, { limited: { until: "2026-01-01" } }, { limited: { from: "2999-01-01T00:00" } }]) {
    await s.put(revision++, change as Partial<Product>);
    assert.deepEqual([refused(await s.order(s.alex, ALEX)), await on()], [gone, []], JSON.stringify(change));
    await assert.rejects(s.shop.setOpen("koala_buddy", true, "test", "x").then(() => { if ("limited" in change) throw new Error("only closed for now"); }));
  }
  await s.put(revision++, {}, { store: false });
  assert.deepEqual(refused(await s.order(s.alex, ALEX)), gone);
  // Listed, but its file was taken back or never came.
  await s.put(revision++, {}, undefined, (list) => list.withdrawn.push(list.files.find((f: any) => f.id === "koala_buddy").sha256));
  assert.deepEqual(refused(await s.order(s.alex, ALEX)), gone);
  await s.put(revision++, { discount: { percent: 25 }, limited: { supply: 1 } });
  assert.equal((await s.order(s.alex, ALEX, { price: 750 })).status, 200);
  assert.deepEqual(await on(), []);
  s.right();
});

test("content that Koala Client didn't sign changes no price and sells nothing new", async () => {
  const s = await shop("signature");
  const { readFileSync, writeFileSync } = await import("node:fs");
  const index = join(s.place, "content.index");
  writeFileSync(index, readFileSync(index, "utf8").replace('"revision":2', '"revision":3'));
  await s.content.look();
  assert.match(s.content.problem ?? "", /signed/);
  assert.equal(s.content.revision, 2);
  assert.equal((await s.order(s.alex, ALEX)).body.order.price, 1000);
});

test("a discount counts only in its time", () => {
  const p = (discount: object) => priceOf({ ...SOLD, discount } as any, Date.UTC(2027, 0, 10))?.price;
  assert.deepEqual([p({ percent: 33 }), p({ percent: 10, from: "2027-01-11" }), p({ percent: 10, until: "2027-01-10" }), p({ percent: 10, from: "2027-01-10T00:00", until: "2027-02-01" })], [670, 1000, 1000, 900]);
  assert.equal(priceOf({ ...SOLD, price: { LEAVES: 0.5 } }), null);
});

test("a wallet holds whole Leaves between nothing and the most, and its history can't be touched", async () => {
  const { wallet, db, right } = await shop("wallet");
  const add = (delta: number) => () => wallet.add({ uuid: ALEX, delta, kind: delta < 0 ? "deduction" : "grant", who: "test" });
  for (const delta of [0, 0.5, NaN, Infinity, 2 ** 53, MOST + 1]) assert.throws(add(delta), /no amount/);
  assert.throws(add(-100_001), /not enough/);
  assert.throws(add(MOST), /no more/);
  for (const sql of ["UPDATE ledger SET delta = 5", "DELETE FROM ledger", "UPDATE about SET value = 'production'"]) {
    if (sql.includes("about")) db.run("INSERT OR IGNORE INTO about VALUES ('environment', 'development')");
    assert.throws(() => db.run(sql), /never changes|stays/);
  }
  assert.throws(() => db.run("UPDATE wallets SET balance = 999999 WHERE uuid = ?", ALEX), /only the ledger/);
  assert.throws(() => db.run("UPDATE wallets SET balance = -1 WHERE uuid = ?", ALEX), /CHECK|only the ledger/);
  db.run("INSERT INTO players (uuid) VALUES (?) ON CONFLICT DO NOTHING", STEVE);
  assert.throws(() => db.run("INSERT INTO wallets VALUES (?, 500)", STEVE), /only the ledger/);
  assert.throws(() => db.run("INSERT INTO ledger (id, uuid, delta, balance, kind, who, reason, key, request, at) VALUES ('x', ?, 5, 5, 'grant', 'x', '', 'x', '', 1)", ALEX), /add up/);
  assert.equal(wallet.balance(ALEX), 100_000);
  right();
});

test("a refund gives the Leaves back once: an own purchase goes, a gift stays", async () => {
  const s = await shop("refunds");
  const own = (await s.order(s.alex, ALEX)).body.order.id;
  await s.ask("PUT", "/v1/equipped", { slot: "shoulder", item: "koala_buddy" }, s.alex);
  const gift = (await s.order(s.alex, ALEX, { gift: (await s.find(s.alex, "Steve")).body.token })).body.order.id;
  assert.throws(() => s.shop.disputes.settle("leaves", own, "refund"), /only refunded/);
  assert.throws(() => s.shop.disputes.settle("leaves", own, "fraud", { who: "admin", note: "x" }), /only refunded/);
  assert.deepEqual([s.shop.reverse(own, "admin", "a mistake").took, (await s.me(s.alex)).equipped, s.wallet.balance(ALEX)], [["koala_buddy"], {}, 99_000]);
  assert.throws(() => s.shop.reverse(own, "admin", "again"), /already/);
  assert.deepEqual([s.shop.reverse(gift, "admin", "a mistake").stays, s.ownership.owned(STEVE), s.wallet.balance(ALEX)], [true, ["koala_buddy"], 100_000]);
  assert.deepEqual((await s.ask("GET", "/v1/history", undefined, s.alex)).body.lines.map((l: any) => [l.kind, l.refunded]), [["refund", false], ["refund", false], ["gift", true], ["purchase", true], ["grant", false]]);
  // It can be bought again.
  assert.equal((await s.order(s.alex, ALEX)).status, 200);
  // A grant is undone too, but never below nothing.
  const grant = s.wallet.lines(ALEX).at(-1)?.id ?? "";
  assert.throws(() => s.shop.reverse(grant, "admin", "wrong player"), /not enough/);
  const small = s.wallet.add({ uuid: STEVE, delta: 50, kind: "grant", who: "admin" });
  const back = s.shop.reverse(small.id, "admin", "wrong player").line;
  assert.deepEqual([back.kind, s.wallet.balance(STEVE)], ["reversal", 0]);
  assert.throws(() => s.shop.reverse(back.id, "admin", "to and fro"), /isn't undone/);
  s.right();
});

test("the beta reward is one for each account, and leaves what was bought alone", async () => {
  const s = await shop("beta");
  const { rewards } = s.shop;
  const claim = (session: string, reward: unknown = "beta") => s.ask("POST", "/v1/rewards/claim", { reward }, session);
  assert.deepEqual(refused(await claim(s.steve)), [403, "not_eligible"]);
  assert.equal((await claim(s.steve, "toString")).status, 404);
  assert.deepEqual([rewards.allow("beta", STEVE, "admin", "tester"), rewards.allow("beta", STEVE, "admin", "tester")], [true, false]);
  assert.deepEqual([rewards.disallow("beta", STEVE, "admin", "no"), (await claim(s.steve)).status, rewards.allow("beta", STEVE, "admin", "yes")], [true, 403, true]);
  assert.deepEqual((await s.me(s.steve)).rewards, [{ id: "beta", cosmetic: "koala_buddy", name: "Beta reward" }]);
  assert.deepEqual((await s.me(s.steve)).owned, []);
  const many = await Promise.all(Array.from({ length: 5 }, () => claim(s.steve)));
  assert.deepEqual(many.map((m) => [m.body.reward, m.body.me.owned]), Array(5).fill(["delivered", ["koala_buddy"]]));
  assert.deepEqual([(await s.me(s.steve)).rewards, rewards.disallow("beta", STEVE, "admin", "no")], [[], false]);
  // Alex bought it first: nothing is paid back, and a later refund leaves the reward's copy.
  const id = (await s.order(s.alex, ALEX)).body.order.id;
  rewards.allow("beta", ALEX, "admin", "tester");
  assert.deepEqual([(await claim(s.alex)).body.reward, s.wallet.balance(ALEX)], ["owned", 99_000]);
  s.shop.reverse(id, "admin", "asked for");
  assert.deepEqual(s.ownership.owned(ALEX), ["koala_buddy"]);
  // Taken by an administrator, it can't be claimed again.
  assert.equal(s.ownership.revoke(STEVE, "koala_buddy"), true);
  assert.deepEqual([(await claim(s.steve)).body.me.owned, rewards.allow("beta", STEVE, "admin", "again")], [[], false]);
  s.right();
});

test("a product of two parts is bought, given and rewarded whole", async () => {
  const s = await shop("parts", null, { cosmetics: ["koala_buddy", "koala_buddy_left"] });
  const both = ["koala_buddy", "koala_buddy_left"];
  const bought = await s.order(s.alex, ALEX);
  assert.deepEqual([bought.body.me.owned, bought.body.me.leaves], [both, 99_000]);
  // One is worn at a time.
  for (const item of both) assert.deepEqual((await s.ask("PUT", "/v1/equipped", { slot: "shoulder", item }, s.alex)).body.equipped, { shoulder: item });
  // Who has one part still gets the other from the reward.
  s.ownership.grant(STEVE, "koala_buddy", "admin", "Steve");
  s.shop.rewards.allow("beta", STEVE, "admin", "tester");
  const { body } = await s.ask("POST", "/v1/rewards/claim", { reward: "beta" }, s.steve);
  assert.deepEqual([body.reward, body.me.owned], ["delivered", both]);
  const gift = await s.find(s.alex, "Steve");
  assert.deepEqual([gift.body.code, s.wallet.balance(ALEX)], ["cannot_receive", 99_000]);
  s.shop.reverse(bought.body.order.id, "admin", "asked for");
  assert.deepEqual([s.ownership.owned(ALEX), s.wallet.balance(ALEX)], [[], 100_000]);
  s.right();
});

test("the books are checked against themselves, and a fault is found", async () => {
  const s = await shop("books");
  await s.order(s.alex, ALEX);
  s.right();
  s.db.run("DROP TRIGGER wallets_stay");
  s.db.run("UPDATE wallets SET balance = 5 WHERE uuid = ?", ALEX);
  s.db.run("UPDATE orders SET state = 'refunded'");
  const wrong = s.wallet.reconcile().join("; ");
  assert.match(wrong, /holds 5, its history adds up to 99000/);
  assert.match(wrong, /is refunded, and its Leaves didn't go back/);
});

test("data of before there were Leaves comes along, with a copy of how it was", async () => {
  const made = join(folder, "form-1-source");
  const s = await service("form-1", made);
  s.ownership.grant(ALEX, "hat_a", "test", "Alex");
  s.cosmetics.equip(ALEX, "hat", "hat_a");
  s.stop();
  // As the program before this one left it.
  const old = new DatabaseSync(join(made, FILE));
  for (const { name } of old.prepare("SELECT name FROM sqlite_schema WHERE type = 'trigger' AND tbl_name IN ('ledger', 'wallets', 'about', 'log', 'claims')").all()) old.exec(`DROP TRIGGER ${name}`);
  for (const table of ["claims", "notices", "rewards", "offers", "ledger", "wallets", "about"]) old.exec(`DROP TABLE ${table}`);
  old.exec("PRAGMA user_version = 1");
  old.close();
  assert.equal(check(join(made, FILE)).owned, 1);
  const elsewhere = join(folder, "form-1.db");
  backUp(made);
  copyFileSync(join(made, "backup", readdirSync(join(made, "backup"))[0]), elsewhere);

  const db = new Database(made, "production");
  assert.deepEqual([db.environment, db.all("SELECT uuid, cosmetic FROM equipped").length, new Wallet(db).balance(ALEX)], ["production", 1, 0]);
  db.close();
  assert.equal(check(join(made, "before-form-3.db")).owned, 1);
  // An old copy put back comes along as well.
  const back = join(folder, "form-1-back");
  mkdirSync(back);
  restore(elsewhere, back);
  const again = new Database(back, "development");
  new Wallet(again).add({ uuid: ALEX, delta: 5, kind: "grant", who: "test" });
  assert.deepEqual([again.all("SELECT * FROM owned").length, new Wallet(again).reconcile()], [1, []]);
  again.close();
  rmSync(elsewhere);
});

test("test data and the real players' never mix", () => {
  const place = join(folder, "marked");
  new Database(place, "production").close();
  assert.throws(() => new Database(place, "development"), /this is the production data, not development/);
  new Database(place, "production").close();
  const other = join(folder, "marked-dev");
  new Database(other, "development").close();
  assert.throws(() => new Database(other, "production"), /development data/);
});

test("a copy brings wallets and gifts back as they were", async () => {
  const data = join(folder, "wallet-copy");
  const s = await shop("wallet-copy", data);
  await s.order(s.alex, ALEX, { gift: (await s.find(s.alex, "Steve")).body.token });
  const copy = backUp(data);
  await s.order(s.alex, ALEX);
  s.stop();
  restore(copy, data);
  const back = await shop("wallet-copy", data);
  assert.deepEqual([back.wallet.balance(ALEX), back.ownership.owned(ALEX), back.ownership.owned(STEVE)], [99_000, [], ["koala_buddy"]]);
  back.right();
  back.stop();
});
