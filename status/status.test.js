// Run with: node --test status/status.test.js
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { length, message, send } from "./alerts.js";
import { news, read, record, setUp, told } from "./history.js";
import { page } from "./page.js";
import { accept, keep, trouble } from "./reports.js";
import { generateKeyPairSync, sign } from "node:crypto";
import { SERVICES, check } from "./services.js";

const MIN = 60_000;
const T = Date.UTC(2027, 0, 10, 12);
function store() {
  const db = new DatabaseSync(":memory:");
  const sql = (query, ...values) => db.prepare(query).all(...values);
  setUp(sql);
  return sql;
}
const all = (api = true) => ({ website: true, api, discord: true });

test("one failed check is not an outage, two are", () => {
  const sql = store();
  record(sql, all(), T);
  record(sql, all(false), T + MIN);
  assert.equal(read(sql).outages.length, 0);
  record(sql, all(), T + 2 * MIN);
  record(sql, all(false), T + 3 * MIN);
  record(sql, all(false), T + 4 * MIN);
  record(sql, all(false), T + 5 * MIN);
  assert.deepEqual({ ...read(sql).outages[0] }, { service: "api", start: T + 3 * MIN, end: null });
  assert.match(page(read(sql), T + 5 * MIN, ""), /Player service is down/);
  record(sql, all(), T + 10 * MIN);
  assert.equal(read(sql).outages[0].end, T + 10 * MIN);
  const html = page(read(sql), T + 10 * MIN, "");
  assert.match(html, /Everything is working/);
  assert.match(html, /was down for 7 min/);
  const day = read(sql).days.find((d) => d.service === "api");
  assert.deepEqual([day.checks, day.fails], [7, 4]);
});

test("it never says working without a recent check", () => {
  const sql = store();
  assert.doesNotMatch(page(read(sql), T, ""), />Working<|Everything is working/);
  record(sql, all(), T);
  assert.match(page(read(sql), T + MIN, ""), /Everything is working/);
  const old = page(read(sql), T + 10 * MIN, "");
  assert.match(old, /The checks have stopped/);
  assert.doesNotMatch(old, />Working</);
});

test("100% only where nothing failed, and old days go", () => {
  const sql = store();
  for (let i = 0; i < 1440 * 3; i++) record(sql, { website: i !== 5 }, T + i * MIN);
  assert.match(page(read(sql), T + 1440 * 3 * MIN, ""), /99\.97% working/);
  record(sql, { website: true }, T + 200 * 1440 * MIN);
  assert.equal(read(sql).days.length, 1);
});

test("a check knows right answers from wrong ones", async () => {
  const [website, , discord] = SERVICES;
  const say = (status, headers) => async () => new Response(null, { status, headers });
  assert.equal(await check(website, say(200)), true);
  assert.equal(await check(website, say(503)), false);
  assert.equal(await check(website, async () => { throw new Error("no answer"); }), false);
  assert.equal(await check(discord, say(302, { location: "https://discord.gg/abc" })), true);
  assert.equal(await check(discord, say(302, { location: "https://elsewhere.example/" })), false);
});

test("Discord hears of each change once, and again only if it failed", () => {
  const sql = store();
  record(sql, all(), T);
  assert.deepEqual(news(sql).map((n) => n.id), ["hello"]);
  told(sql, news(sql));
  record(sql, all(false), T + MIN);
  assert.equal(news(sql).length, 0);
  record(sql, all(false), T + 2 * MIN);
  assert.match(message(news(sql)), /Player service is down\*\* since <t:\d+:t>/);
  record(sql, all(false), T + 3 * MIN);
  assert.equal(news(sql).length, 1, "not told yet, so still news");
  told(sql, news(sql));
  record(sql, all(false), T + 4 * MIN);
  assert.equal(news(sql).length, 0);
  record(sql, all(), T + 9 * MIN);
  assert.match(message(news(sql)), /Player service works again\.\*\* It was down for 8 min/);
  told(sql, news(sql));
  assert.equal(news(sql).length, 0);
  assert.deepEqual([length(90 * MIN), length(1500 * MIN)], ["1 h 30 min", "1 d 1 h"]);
});

test("an alert goes only to a Discord webhook, and counts only when taken", async () => {
  const hook = "https://discord.com/api/webhooks/123/abc_D-e";
  let sent;
  const say = (status) => async (url, init) => ((sent = { url, ...JSON.parse(init.body) }), new Response(null, { status }));
  assert.equal(await send(hook, [{ id: "hello", down: 1 }], say(200)), true);
  assert.equal(sent.url, hook + "?wait=true");
  assert.deepEqual(sent.allowed_mentions, { parse: [] });
  assert.equal(await send(hook, [], say(404)), false);
  assert.equal(await send(hook, [], async () => { throw new Error("no answer"); }), false);
  sent = null;
  assert.equal(await send("https://elsewhere.example/api/webhooks/1/a", [], say(200)), false);
  assert.equal(sent, null);
});

const { privateKey, publicKey } = generateKeyPairSync("ed25519");
const hosts = { vault: { public: publicKey.export({ format: "der", type: "spki" }).subarray(12).toString("base64"), quiet: 60, backup: 26 } };
const signed = (said, key = privateKey) => {
  const body = JSON.stringify(said);
  return new Request("https://x/report", { method: "POST", body, headers: { "x-koala-signature": sign(null, Buffer.from(body), key).toString("base64") } });
};
const fine = (at, used = 50, backup = { good: at, problem: "" }) => ({ host: "vault", at, disks: [{ name: "/", used }], backup });

test("only a machine's own fresh and signed report counts, once", async () => {
  const sql = store();
  const said = await accept(signed(fine(T)), hosts, T);
  assert.equal(said.host, "vault");
  assert.deepEqual([keep(sql, said, T), keep(sql, said, T + 1)], [true, false]);
  const other = generateKeyPairSync("ed25519").privateKey;
  for (const [request, now] of [
    [signed(fine(T), other), T],
    [signed(fine(T)), T + 11 * MIN],
    [signed({ ...fine(T), host: "toString" }), T],
    [signed({ ...fine(T), disks: [{ name: "/", used: "9" }].concat([{ name: "/", used: 101 }]) }), T],
    [new Request("https://x/report", { method: "POST", body: JSON.stringify(fine(T)) }), T],
    [new Request("https://x/report", { method: "POST", body: "no" }), T],
  ]) assert.equal(await accept(request, hosts, now), null);
});

test("70, 80 and 90% are each said once, and it doesn't flutter", () => {
  const sql = store();
  const heard = [];
  [50, 70, 71, 69, 70, 81, 92, 91, 60].forEach((used, i) => {
    keep(sql, fine(T + i * MIN, used), T + i * MIN);
    const items = trouble(sql, hosts, T + i * MIN);
    heard.push(...items.map((n) => `${n.down}`));
    told(sql, items);
  });
  assert.deepEqual(heard, ["1", "2", "3", "0"]);
});

test("a failed or old backup and a silent machine are news, and so is their end", () => {
  const sql = store();
  const step = (said, now) => {
    if (said) keep(sql, said, now);
    const items = trouble(sql, hosts, now);
    told(sql, items);
    return message(items).split("\n").slice(0, -1).join("\n");
  };
  assert.equal(step(null, T), "");
  assert.equal(step(fine(T), T), "");
  assert.match(step(fine(T + MIN, 50, { good: T, problem: "there is no room @everyone" }), T + MIN), /needs a look.*there is no room {2}everyone/);
  assert.match(step(fine(T + 2 * MIN), T + 2 * MIN), /in order again/);
  assert.match(step(fine(T + 27 * 60 * MIN, 50, { good: T, problem: "" }), T + 27 * 60 * MIN), /needs a look/);
  assert.match(step(null, T + 29 * 60 * MIN), /gone quiet/);
});
