// Run with: node --test api/koala-admin.test.ts
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { ALEX, BUDDY, HATS, KEY, LEFT, SOLD, STEVE, folder, release, service } from "./fixtures.ts";
import { koalaAdmin, leaves, parse } from "./koala-admin.ts";

const WHY = ["--reason", "a test"];

async function set(name: string) {
  const data = join(folder, name);
  const s = await service(name, data);
  release(name, 2, [...HATS, BUDDY], () => {}, [SOLD]);
  await s.content.look();
  const env = { KOALA_CONTENT: s.place, KOALA_CONTENT_KEY: KEY, KOALA_CONTENT_CHANNEL: "test", KOALA_API_DATA: data, KOALA_DEV_PLAYERS: "Alex,Steve" };
  const run = (line: string, more: string[] = [], input = "", using: NodeJS.ProcessEnv = env) => koalaAdmin(["--env", "development", "--operator", "tester", ...line.split(" "), ...more], using, input);
  return { ...s, env, run };
}

test("Leaves are granted and taken, with the account shown and everything written down", async () => {
  const s = await set("admin-leaves");
  const given = await s.run("leaves grant alex 100,000", WHY);
  assert.match(given.text, /^Alex {2}[0-9a-f-]{36} {2}\(made up, for tests\)\nGiven: 100,000 Leaves\. Before: 0 Leaves\. Now: 100,000 Leaves\.$/);
  assert.equal((await s.run(`leaves balance ${ALEX}`)).text.split("\n")[1], "100,000 Leaves");
  await s.run("leaves remove Alex 1", WHY);
  await assert.rejects(s.run("leaves remove Alex 100000", WHY), /not enough/);
  for (const amount of ["0", "-5", "1.5", "1e3", "x", "", "99999999999"]) await assert.rejects(s.run(`leaves grant Alex ${amount}`, WHY), /How many/);
  const lines = s.wallet.lines(ALEX);
  assert.deepEqual(lines.map((l) => [l.delta, l.balance, l.who, l.reason]), [[-1, 99_999, "admin tester", "a test"], [100_000, 100_000, "admin tester", "a test"]]);
  assert.match((await s.run("audit")).text, /admin tester {2}leaves grant .* 100000 lt_[0-9a-f]{24}: a test/);
  assert.match((await s.run("reconcile")).text, /1 wallets with 99,999 Leaves/);
  assert.deepEqual([leaves(1), leaves(0), leaves(1000)], ["1 Leaf", "0 Leaves", "1,000 Leaves"]);
});

test("nothing happens without an environment, a reason, a known account or the right to it", async () => {
  const s = await set("admin-rules");
  const plain = (...a: string[]) => koalaAdmin(a, s.env);
  await assert.rejects(plain("leaves", "grant", "Alex", "5", ...WHY), /Say which data/);
  await assert.rejects(plain("--env", "real", "leaves", "balance", "Alex"), /Say which data/);
  await assert.rejects(s.run("leaves grant Alex 5"), /reason/);
  await assert.rejects(s.run("leaves grant Alex 5", ["--reason", "  "]), /reason/);
  await assert.rejects(s.run("leaves grant not-a-player! 5", WHY), /no Minecraft name/);
  assert.throws(() => parse(["leaves", "steal"]), /koala-admin/);
  assert.throws(() => parse(["audit", "--force"]), /no --force/);
  // The production data needs a named administrator, and development data never passes for it.
  const real = (admins?: string) => koalaAdmin(["--env", "production", "--operator", "tester", "leaves", "grant", ALEX, "5", ...WHY], { ...s.env, KOALA_ADMINS: admins });
  await assert.rejects(real(), /no administrator/);
  await assert.rejects(real("somebody"), /no administrator/);
  await assert.rejects(real("tester"), /development data, not production/);
  assert.equal(s.wallet.balance(ALEX), 0);
});

test("a try changes nothing, and what was shown is what is done", async () => {
  const s = await set("admin-dry");
  const tried = await s.run("leaves grant Alex 500", [...WHY, "--dry-run"]);
  assert.match(tried.text, /Now: 500 Leaves/);
  assert.deepEqual([tried.expect, s.wallet.balance(ALEX), s.ownership.history(ALEX)], [ALEX, 0, []]);
  // The name went to somebody else between looking and doing.
  await assert.rejects(s.run("leaves grant Steve 500", [...WHY, "--expect", ALEX]), /another account/);
  assert.equal(s.wallet.balance(STEVE), 0);
});

test("the same grant twice by mistake is one", async () => {
  const s = await set("admin-twice");
  await s.run("leaves grant Alex 500", [...WHY, "--key", "ticket-17"]);
  assert.match((await s.run("leaves grant Alex 500", [...WHY, "--key", "ticket-17"])).text, /done already/);
  await assert.rejects(s.run("leaves grant Alex 600", [...WHY, "--key", "ticket-17"]), /something else/);
  await assert.rejects(s.run("leaves grant Alex 500", WHY), /--again/);
  assert.equal(s.wallet.balance(ALEX), 500);
  await s.run("leaves grant Alex 500", [...WHY, "--again"]);
  await s.run("leaves grant Alex 501", WHY);
  assert.equal(s.wallet.balance(ALEX), 1501);
});

test("cosmetics, the store and transactions", async () => {
  const s = await set("admin-store");
  assert.match((await s.run("store list")).text, /koala_buddy +not sold {2}1,000 Leaves/);
  await assert.rejects(s.run("store enable bundle", WHY), /available/);
  await assert.rejects(s.run("store enable nothing", WHY), /no such product/);
  assert.match((await s.run("store enable koala_buddy", WHY)).text, /is for sale/);
  assert.equal((await s.run("store enable koala_buddy", WHY)).nothing, true);
  await s.run("leaves grant Alex 5000", WHY);
  const alex = await s.signIn("Alex");
  const bought = (await s.ask("POST", "/v1/orders", { key: "0123456789abcdef", account: ALEX, product: "koala_buddy", price: 1000 }, alex)).body.order.id;
  await s.run("store disable koala_buddy", WHY);
  assert.deepEqual((await s.ask("GET", "/v1/store")).body.sale, {});
  assert.match((await s.run(`transaction ${bought}`)).text, /order: koala_buddy, paid/);
  assert.match((await s.run("inventory Alex")).text, new RegExp(`koala_buddy {2}bought or given ${bought}`));
  assert.match((await s.run("cosmetic revoke Alex koala_buddy", WHY)).text, /no grant .* reverse that transaction/);
  assert.match((await s.run("cosmetic grant Alex hat_a", WHY).catch((e) => e)).message, /file isn't right/);
  await s.run("cosmetic grant Steve koala_buddy", WHY);
  assert.deepEqual((await s.ask("GET", "/v1/me", undefined, await s.signIn("Steve"))).body.notices.map((n: any) => [n.kind, n.name, n.from]), [["grant", "KOALA_BUDDY", null]]);
  await s.run("cosmetic revoke Steve koala_buddy", WHY);
  assert.deepEqual(s.ownership.owned(STEVE), []);
  assert.match((await s.run(`reverse ${bought}`, WHY)).text, /Undone: purchase of 1,000 Leaves\. Now: 5,000 Leaves\. Taken back: koala_buddy/);
  await assert.rejects(s.run(`reverse ${bought}`, WHY), /already/);
  assert.match((await s.run("transactions Alex")).text, /\+1,000 .* refund/);
  assert.match((await s.run("player inspect Alex")).text, /5,000 Leaves\n {2}owns: nothing\n {2}beta reward: none/);
  await s.run("reconcile");
});

test("a reviewed list of beta players is taken whole or not at all, and twice is once", async () => {
  const s = await set("admin-beta");
  await assert.rejects(s.run("beta import list", WHY, "Alex\nnot a name\n"), /Nothing was done/);
  assert.equal(s.shop.rewards.state("beta", ALEX), "none");
  const list = `# the first testers\nAlex\n\n${STEVE}  # Steve\nalex\n`;
  assert.match((await s.run("beta import list", [...WHY, "--dry-run"], list)).text, /2 may take/);
  assert.equal(s.shop.rewards.state("beta", ALEX), "none");
  assert.match((await s.run("beta import list", WHY, list)).text, /2 may take/);
  assert.match((await s.run("beta import list", WHY, list)).text, /0 may take the beta reward now, 2 could/);
  assert.match((await s.run("beta grant Alex", WHY)).text, /Nothing to do/);
  assert.match((await s.run("beta revoke Steve", WHY)).text, /May not/);
  assert.deepEqual([s.ownership.owned(ALEX), s.shop.rewards.state("beta", STEVE)], [[], "taken back"]);
  assert.match((await s.run("beta list")).text, /Alex +waiting {2}a test/);
});

test("for a program, the tool writes its answer and nothing else", async () => {
  const s = await set("admin-json");
  const tool = (...a: string[]) => spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", join(import.meta.dirname, "koala-admin.ts"), "--env", "development", "--json", "--yes", ...a], { env: { ...process.env, ...s.env }, encoding: "utf8" });
  const given = JSON.parse(tool("leaves", "grant", "Alex", "500", ...WHY).stdout);
  assert.deepEqual([given.environment, given.uuid, given.balance, s.wallet.balance(ALEX)], ["development", ALEX, 500, 500]);
  const wrong = tool("leaves", "remove", "Alex", "501", ...WHY);
  assert.notEqual(wrong.status, 0);
  assert.equal(s.wallet.balance(ALEX), 500);
});

test("a beta award is one for each Minecraft account and each Discord account, and says so", async () => {
  const s = await set("admin-award");
  release("admin-award", 3, [...HATS, BUDDY, LEFT], () => {}, [{ ...SOLD, cosmetics: ["koala_buddy", "koala_buddy_left"] }]);
  await s.content.look();
  const [ann, bob] = ["123456789012345678", "223456789012345678"];
  const alex = await s.signIn("Alex");
  const code = async (session: string) => (await s.ask("GET", "/v1/me", undefined, session)).body.code as string;
  const mine = await code(alex);
  assert.match(mine, /^KOALA-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
  assert.equal(await code(alex), mine);
  const theirs = await code(await s.signIn("Steve"));
  assert.notEqual(theirs, mine);
  const award = (who: string, discord: string, ticket: string, said: string, more: string[] = []) => s.run(`beta award ${who} --discord ${discord} --ticket ${ticket} --code ${said}`, more);

  await assert.rejects(award("Alex", ann, "claim-1", theirs), /claim code isn't/);
  await assert.rejects(award("Alex", "ann#1234", "claim-1", mine), /17 to 20 digits/);
  await assert.rejects(s.run("beta award Alex --discord " + ann), /It needs/);
  assert.match((await s.run("beta check Alex")).text, /Has not had/);
  // A try leaves nothing behind.
  assert.match((await award("Alex", ann, "claim-1", mine, ["--dry-run"])).text, /Given: koala_buddy/);
  assert.deepEqual([s.ownership.owned(ALEX), s.shop.rewards.claims("beta")], [[], []]);

  const given = await award("Alex", ann, "claim-1", mine.toLowerCase());
  assert.match(given.text, /Given: koala_buddy\. Owned now: koala_buddy, koala_buddy_left\. Discord user 123456789012345678, ticket claim-1/);
  assert.deepEqual(s.ownership.owned(ALEX), ["koala_buddy", "koala_buddy_left"]);
  const me = (await s.ask("GET", "/v1/me", undefined, alex)).body;
  assert.deepEqual([me.code, me.rewards, me.notices.length], [null, [], 1]);
  // The same once more, and everything that would make it two.
  assert.equal((await award("Alex", ann, "claim-9", mine)).nothing, true);
  await assert.rejects(award("Alex", bob, "claim-2", mine), /Minecraft account had it already, for Discord user 123456789012345678 in ticket claim-1/);
  await assert.rejects(award("Steve", ann, "claim-3", theirs), /Discord user had it already/);
  assert.match((await s.run(`beta check ${ann}`)).text, /HAD the beta reward[\s\S]*ticket claim-1 {2}by admin tester/);
  assert.equal(s.shop.rewards.claims("beta").length, 1);
  assert.equal((await s.ask("GET", "/v1/me", undefined, alex)).body.notices.length, 1);

  // A mistake: both may have it again, what they own for another reason stays, and history keeps all of it.
  await s.run("cosmetic grant Alex koala_buddy_left", WHY);
  await assert.rejects(s.run("beta undo Alex"), /reason/);
  assert.match((await s.run("beta undo Alex", WHY)).text, /Taken back/);
  assert.equal((await s.run("beta undo Alex", WHY)).nothing, true);
  assert.deepEqual(s.ownership.owned(ALEX), ["koala_buddy_left"]);
  await award("Steve", ann, "claim-3", theirs);
  await award("Alex", bob, "claim-4", mine);
  assert.match((await s.run("beta list")).text, /ticket claim-1 .* UNDONE .*: a test/);
  for (const sql of ["DELETE FROM claims", "UPDATE claims SET discord = '999999999999999999'", "UPDATE claims SET undone = NULL, undone_who = NULL, undone_reason = NULL"]) assert.throws(() => s.db.run(sql), /history never changes/);
  assert.match((await s.run("reconcile")).text, /All adds up/);
});

test("real players get the beta reward only for a ticket", async () => {
  const s = await set("admin-award-real");
  for (const line of ["beta grant Alex", "beta import list"])
    await assert.rejects(koalaAdmin(["--env", "production", "--operator", "tester", ...line.split(" "), ...WHY], { ...s.env, KOALA_ADMINS: "tester" }, "Alex"), /beta award/);
});
