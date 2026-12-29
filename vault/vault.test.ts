// Run with: node --test vault/vault.test.ts   (needs openssl)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { backUp, check } from "../api/backup.ts";
import { Database } from "../api/database.ts";
import { keep, type Point } from "./retain.ts";
import { type Settings, Vault } from "./vault.ts";

const DAY = 86_400_000;
const T = Date.UTC(2027, 0, 1, 3);
const root = mkdtempSync(join(tmpdir(), "koala-vault-"));
after(() => rmSync(root, { recursive: true, force: true }));
const ssl = (...args: string[]) => execFileSync("openssl", args, { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, MSYS_NO_PATHCONV: "1" } });
for (const who of ["vault", "owner", "thief"]) ssl("req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:P-256", "-nodes", "-days", "36500", "-subj", `/CN=${who}`, "-keyout", join(root, `${who}.key`), "-out", join(root, `${who}.crt`));
const seal = (from: string, to: string) => ssl("cms", "-encrypt", "-binary", "-stream", "-aes-256-gcm", "-outform", "DER", "-in", from, "-out", to, join(root, "vault.crt"), join(root, "owner.crt"));

let n = 0;
function setUp(more: Partial<Settings> = {}) {
  const at = join(root, `t${n++}`);
  mkdirSync(at);
  const sealed = join(at, "sealed");
  const data = join(at, "data");
  const db = new Database(data);
  const players = (many: number) => {
    db.whole(() => {
      db.run("DELETE FROM players");
      for (let i = 0; i < many; i++) db.run("INSERT INTO players (uuid) VALUES (?)", i.toString(16).padStart(32, "0"));
    });
    seal(backUp(data), sealed);
  };
  players(100);
  after(() => db.close());
  const settings: Settings = {
    folder: join(at, "vault"), key: join(root, "vault.key"), cert: join(root, "vault.crt"), most: 1e9, free: 0,
    fetch: [process.execPath, "-e", "process.stdout.write(require('fs').readFileSync(process.argv[1]))", sealed], ...more,
  };
  return { at, sealed, players, settings, vault: new Vault(settings) };
}
const days = (list: Point[]) => list.map((p) => new Date(p.at).toISOString().slice(0, 10));
const daily = (many: number, bytes = 1): Point[] => Array.from({ length: many }, (_, i) => ({ name: `p${i}`, at: T + i * DAY, bytes }));

test("a year of daily copies becomes 7 days, 4 weeks and 3 months", () => {
  let have: Point[] = [];
  for (const p of daily(365)) have = keep([...have, p]).keep;
  // 31 December 2027 is a Friday.
  assert.deepEqual(days(have), ["2027-12-31", "2027-12-30", "2027-12-29", "2027-12-28", "2027-12-27", "2027-12-26", "2027-12-25", "2027-12-19", "2027-12-12", "2027-11-30", "2027-10-31"]);
});

test("old copies stay when new ones stop coming, and two on one day are one", () => {
  const { keep: kept } = keep(daily(10));
  assert.deepEqual(keep(kept).drop, []);
  const twice = keep([...daily(3), { name: "again", at: T + 2 * DAY + 3600_000, bytes: 1 }]);
  assert.deepEqual([twice.keep.length, twice.drop.map((p) => p.name)], [3, ["p2"]]);
});

test("too little space takes the oldest first, and never the last three days", () => {
  const little = keep(daily(60, 10), 60);
  assert.deepEqual([little.keep.length, little.bytes], [6, 60]);
  const none = keep(daily(60, 10), 5);
  assert.deepEqual([none.keep.length, days(none.keep)[0]], [3, "2027-03-01"]);
  assert.ok(none.bytes > 5);
});

test("a copy comes in sealed, is checked, rehearsed, and opens with the owner's key alone", async () => {
  const { vault, settings } = setUp();
  const done = await vault.fetch(T);
  assert.deepEqual([done.kept, done.look], [1, []]);
  const file = join(settings.folder, "points", done.name);
  assert.ok(!readFileSync(file).includes("SQLite format"));
  assert.deepEqual(await vault.verify(), { checked: 1 });
  assert.equal((await vault.rehearse()).players, 100);
  const open = join(root, "opened.db");
  ssl("cms", "-decrypt", "-binary", "-inform", "DER", "-in", file, "-recip", join(root, "owner.crt"), "-inkey", join(root, "owner.key"), "-out", open);
  assert.equal(check(open).players, 100);
  assert.throws(() => ssl("cms", "-decrypt", "-binary", "-inform", "DER", "-in", file, "-recip", join(root, "thief.crt"), "-inkey", join(root, "thief.key"), "-out", join(root, "no.db")));
  assert.deepEqual(readdirSync(settings.folder), ["points"]);
});

test("rubbish, a cut or changed copy, and a dead server leave everything as it was", async () => {
  const { vault, sealed, settings } = setUp();
  await vault.fetch(T);
  const whole = readFileSync(sealed);
  const changed = Buffer.from(whole);
  changed[whole.length - 500] ^= 1;
  for (const bad of [Buffer.from("rubbish"), Buffer.alloc(0), whole.subarray(0, whole.length - 300), changed]) {
    writeFileSync(sealed, bad);
    await assert.rejects(vault.fetch(T + DAY));
  }
  await assert.rejects(new Vault({ ...settings, fetch: [process.execPath, "-e", "console.error('no route'); process.exit(255)"] }).fetch(T + DAY), /no route/);
  await assert.rejects(new Vault({ ...settings, fetch: ["there-is-no-such-program"] }).fetch(T + DAY));
  assert.equal(vault.list().length, 1);
  assert.deepEqual(readdirSync(settings.folder), ["points"]);
});

test("a wiped or halved service never pushes the good copies out", async () => {
  const { vault, players } = setUp();
  for (let i = 0; i < 3; i++) await vault.fetch(T + i * DAY);
  players(0);
  let last;
  for (let i = 3; i < 14; i++) last = await vault.fetch(T + i * DAY);
  assert.match(last!.look.join(), /much less than before/);
  assert.deepEqual([last!.kept, vault.shrunk().length], [14, 11]);
  await vault.accept();
  players(100);
  const good = await vault.fetch(T + 14 * DAY);
  assert.match(good.look.join(), /much less/);
});

test("a full disk stops new copies and deletes none; a huge copy is cut off", async () => {
  const { vault, settings, sealed } = setUp();
  await vault.fetch(T);
  await assert.rejects(new Vault({ ...settings, free: 5e9, freeNow: () => 5e9 }).fetch(T + DAY), /no room/);
  writeFileSync(sealed, Buffer.alloc(8e6));
  await assert.rejects(new Vault({ ...settings, freeNow: () => 6e6 }).fetch(T + DAY), /larger than there is room/);
  assert.equal(vault.list().length, 1);
});

test("a copy that changed on the disk is found", async () => {
  const { vault, settings } = setUp();
  const { name } = await vault.fetch(T);
  await vault.fetch(T + DAY);
  const file = join(settings.folder, "points", name);
  const bytes = readFileSync(file);
  bytes[bytes.length >> 1] ^= 1;
  writeFileSync(file, bytes);
  await assert.rejects(vault.verify(), new RegExp(name));
  await assert.rejects(vault.rehearse(name));
  copyFileSync(file, file);
  assert.ok(existsSync(file));
});
