// Run with: node --test api/disputes.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { admin } from "./admin.ts";
import { Disputes, type Event } from "./disputes.ts";
import { ALEX, KEY, STEVE, folder, service } from "./fixtures.ts";
import { join } from "node:path";

const order = { source: "shop", ref: "T1", uuid: ALEX, product: "bundle", amount: 499, currency: "AUD" };
const BOTH = ["hat_a", "wings_a"];
const by = { who: "admin", note: "the card's owner wrote to us" };

async function shop(name: string) {
  const s = await service(name);
  const disputes = new Disputes(s.db, s.ownership);
  const state = (ref = "T1") => s.db.all("SELECT state FROM orders WHERE ref = ?", ref)[0].state;
  return { ...s, disputes, state };
}

test("a good refund is no fraud: the payer can go on buying", async () => {
  const { ownership, disputes, state } = await shop("good-refund");
  ownership.fulfil(order);
  assert.equal(disputes.settle("shop", "T1", "refund"), true);
  assert.deepEqual([state(), ownership.owned(ALEX), disputes.onHold(ALEX)], ["refunded", [], false]);
  // The bank's message after it changes nothing: the money went back once.
  assert.equal(disputes.settle("shop", "T1", "dispute"), false);
  assert.equal(disputes.settle("shop", "T1", "lost"), false);
});

test("an open dispute takes nothing, and a won one leaves no trace on the payer", async () => {
  const { ownership, disputes, state } = await shop("won");
  ownership.fulfil(order);
  assert.deepEqual([disputes.settle("shop", "T1", "dispute"), disputes.settle("shop", "T1", "dispute")], [true, false]);
  assert.deepEqual([state(), ownership.owned(ALEX), disputes.onHold(ALEX)], ["disputed", BOTH, true]);
  assert.equal(disputes.settle("shop", "T1", "won"), true);
  assert.deepEqual([state(), ownership.owned(ALEX), disputes.onHold(ALEX)], ["paid", BOTH, false]);
});

test("a lost dispute takes only that order back, until somebody clears the payer", async () => {
  const { ownership, disputes, cosmetics } = await shop("lost");
  ownership.fulfil(order);
  ownership.grant(ALEX, "hat_a");
  cosmetics.equip(ALEX, "wings", "wings_a");
  disputes.settle("shop", "T1", "dispute");
  assert.equal(disputes.settle("shop", "T1", "lost"), true);
  assert.deepEqual([ownership.owned(ALEX), cosmetics.me(ALEX).equipped], [["hat_a"], {}]);
  assert.equal(disputes.onHold(ALEX), true);
  assert.equal(disputes.settle("shop", "T1", "clear", by), true);
  assert.deepEqual([disputes.onHold(ALEX), ownership.owned(ALEX)], [false, ["hat_a"]]);
  assert.equal(disputes.settle("shop", "T1", "fraud", by), true);
  assert.equal(disputes.onHold(ALEX), true);
});

test("who got a present keeps it and isn't blamed, also after fraud", async () => {
  const { ownership, disputes, db } = await shop("innocent");
  ownership.fulfil({ ...order, giver: STEVE });
  for (const event of ["dispute", "lost"] as Event[]) disputes.settle("shop", "T1", event);
  disputes.settle("shop", "T1", "fraud", by);
  assert.deepEqual([ownership.owned(ALEX), disputes.onHold(ALEX), disputes.onHold(STEVE)], [BOTH, false, true]);
  assert.ok(!ownership.history(ALEX).some((l) => ["dispute", "lost", "fraud"].includes(String(l.what))));
  // Only a person can take it, only after fraud, and it can be undone.
  assert.throws(() => disputes.settle("shop", "T1", "fraud", { takePresent: true }), /a person decides/);
  assert.throws(() => disputes.settle("shop", "T1", "refund", { ...by, takePresent: true }), /only taken after fraud/);
  assert.equal(disputes.settle("shop", "T1", "fraud", { ...by, takePresent: true }), true);
  assert.deepEqual([ownership.owned(ALEX), disputes.onHold(ALEX)], [[], false]);
  assert.equal(disputes.settle("shop", "T1", "fraud", { ...by, takePresent: true }), false);
  assert.equal(disputes.settle("shop", "T1", "reinstate", { ...by, note: "wrong person" }), true);
  assert.deepEqual([ownership.owned(ALEX), disputes.onHold(STEVE)], [BOTH, false]);
  assert.equal(db.all("SELECT * FROM events").length, 5);
});

test("a mistake is put right whole, more than once", async () => {
  const { ownership, disputes, state } = await shop("mistake");
  ownership.fulfil(order);
  for (let i = 0; i < 2; i++) {
    disputes.settle("shop", "T1", "fraud", by);
    assert.deepEqual([state(), ownership.owned(ALEX)], ["reversed", []]);
    disputes.settle("shop", "T1", "reinstate", by);
    assert.deepEqual([state(), ownership.owned(ALEX)], ["paid", BOTH]);
  }
  // One that gave nothing new isn't suddenly worth something.
  ownership.fulfil({ ...order, ref: "T2" });
  disputes.settle("shop", "T2", "fraud", by);
  disputes.settle("shop", "T2", "reinstate", by);
  assert.equal(state("T2"), "duplicate");
});

test("the story is whole and can't be rewritten; a shop can't play judge", async () => {
  const { ownership, disputes, db } = await shop("story");
  ownership.fulfil({ ...order, giver: STEVE });
  ownership.fulfil({ ...order, ref: "T2", uuid: STEVE });
  disputes.settle("shop", "T1", "dispute", { note: "case 77" });
  for (const event of ["fraud", "clear", "reinstate"] as Event[]) {
    assert.throws(() => disputes.settle("shop", "T1", event), /a person decides/);
    assert.throws(() => disputes.settle("shop", "T1", event, { who: "admin", note: " " }), /says why/);
  }
  assert.throws(() => disputes.settle("shop", "T1", "delete" as Event), /one of/);
  assert.equal(disputes.settle("shop", "none", "refund"), false);
  const story = disputes.story("shop", "T1");
  assert.deepEqual([story.events.map((e) => [e.what, e.note]), story.payer.uuid, story.payer.orders.length, story.payer.presentsTo, story.stillGives], [[["dispute", "case 77"]], STEVE, 2, { [ALEX]: 1 }, BOTH]);
  assert.throws(() => db.run("UPDATE events SET what = 'won'"), /never changes/);
  assert.throws(() => db.run("DELETE FROM events"), /never changes/);
});

test("the administrator's command follows a case from start to end", async () => {
  const data = join(folder, "case-data");
  const { ownership, place } = await shopAt("case", data);
  ownership.fulfil(order);
  const env = { KOALA_API_DATA: data, KOALA_CONTENT: place, KOALA_CONTENT_KEY: KEY, KOALA_CONTENT_CHANNEL: "test" };
  assert.equal(await admin(["settle", "shop", "T1", "fraud", "stolen", "card"], env), "Written down.");
  await assert.rejects(admin(["settle", "shop", "T1", "clear"], env), /says why/);
  assert.equal(JSON.parse(String(await admin(["orders", ALEX], env))).onHold, true);
  const story = JSON.parse(String(await admin(["case", "shop", "T1"], env)));
  assert.deepEqual([story.events[0].note, story.events[0].who, story.order.state], ["stolen card", "admin", "reversed"]);
});

async function shopAt(name: string, data: string) {
  const s = await service(name, data);
  return { ...s, place: join(folder, name) };
}
