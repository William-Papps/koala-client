// Keeps copies of who owns what on another machine than the service's. Run there, by systemd:
//
//   node vault/vault.ts fetch      brings a new sealed copy, checks it, and lets old ones go
//   node vault/vault.ts verify     reads every kept copy again, and compares it with what it was
//   node vault/vault.ts rehearse   restores the newest into an empty folder and uses it there
//   node vault/vault.ts list
//   node vault/vault.ts accept     the newest copy holds much less than before, and that is right
//
// It fetches; nothing is ever sent to it. So whoever takes over the service's machine finds no
// address, key or right for this one, and can delete nothing here. The most they can do is to give
// bad copies: those are kept beside the good ones, never in their place (see `shrunk`).
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statfsSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { check, restore } from "../api/backup.ts";
import { Database } from "../api/database.ts";
import { type Point, keep } from "./retain.ts";

type Counts = { players: number; owned: number; orders: number };
type Paper = Point & { sha256: string; counts: Counts; accepted?: boolean };
export type Settings = {
  folder: string;
  /** Prints a sealed copy. */
  fetch: string[];
  /** This machine's key and certificate. The owner's own key opens every copy too, and is not here. */
  key: string;
  cert: string;
  /** Bytes all copies may take, and what must stay free on the disk. */
  most: number;
  free: number;
  /** Makes a file unchangeable, and changeable again. Nothing where the system has no such thing. */
  lock?: (file: string, on: boolean) => Promise<void>;
  freeNow?: (folder: string) => number;
};

const NAME = /^koala-\d{8}T\d{6}Z\.cms$/;
const freeOn = (folder: string) => { const s = statfsSync(folder); return s.bavail * s.bsize; };

async function sha256(file: string) {
  const hash = createHash("sha256");
  await pipeline(createReadStream(file), hash);
  return hash.digest("hex");
}

/** Runs a program without a shell. What it says goes to `to`, at most `most` bytes. */
async function run([program, ...args]: string[], to?: string, most = Infinity) {
  const child = spawn(program, args, { stdio: ["ignore", "pipe", "pipe"] });
  let said = "";
  child.stderr.on("data", (d) => (said = (said + d).slice(-300)));
  const ended = new Promise<number | null>((done, fail) => child.on("error", fail).on("close", done));
  // Asked about below, maybe only after it failed.
  ended.catch(() => {});
  let bytes = 0;
  const limit = new Transform({
    transform(part, _, next) {
      bytes += part.length;
      next(bytes > most ? new Error("the copy is larger than there is room for") : null, part);
    },
  });
  const slow = setTimeout(() => child.kill(), 30 * 60_000);
  try {
    if (to) await pipeline(child.stdout, limit, createWriteStream(to, { mode: 0o600 }));
    else child.stdout.resume();
    if ((await ended) !== 0) throw new Error(`${program} failed: ${said.trim() || "it said nothing"}`);
  } catch (error) {
    child.kill();
    throw error;
  } finally {
    clearTimeout(slow);
  }
}

export class Vault {
  readonly #s: Settings;
  readonly #points: string;

  constructor(settings: Settings) {
    this.#s = settings;
    this.#points = join(settings.folder, "points");
    mkdirSync(this.#points, { recursive: true, mode: 0o700 });
  }

  list(): Paper[] {
    return readdirSync(this.#points).filter((f) => NAME.test(f)).sort().map((f) => {
      const paper = `${join(this.#points, f)}.json`;
      if (!existsSync(paper)) throw new Error(`${f} has lost its paper`);
      return JSON.parse(readFileSync(paper, "utf8")) as Paper;
    });
  }

  /** Copies that hold far less than the one before them. While there is one nobody accepted, no copy is let go. */
  shrunk(list = this.list()): Paper[] {
    let good: Counts | null = null;
    return list.filter((p) => {
      const less = good !== null && !p.accepted && (["players", "owned", "orders"] as const).some((k) => good![k] >= 10 && p.counts[k] < good![k] * 0.8);
      if (!less) good = p.counts;
      return less;
    });
  }

  async fetch(now = Date.now()) {
    const list = this.list();
    const room = Math.min(this.#s.most, (this.#s.freeNow ?? freeOn)(this.#s.folder) - this.#s.free);
    // A copy takes room three times while it is checked: sealed, open, and restored.
    const need = Math.max(1_000_000, (list.at(-1)?.bytes ?? 0) * 1.2);
    if (room < need * 3) throw new Error("there is no room for another copy. None was deleted");
    const work = mkdtempSync(join(this.#s.folder, "incoming-"));
    try {
      const sealed = join(work, "sealed");
      await run(this.#s.fetch, sealed, room / 3);
      const counts = await this.#open(sealed, join(work, "open.db"));
      const name = `koala-${new Date(now).toISOString().replace(/[-:]|\.\d+/g, "")}.cms`;
      const to = join(this.#points, name);
      if (existsSync(to)) throw new Error("there is a copy of this second already");
      const paper: Paper = { name, at: now, bytes: statSync(sealed).size, sha256: await sha256(sealed), counts };
      writeFileSync(`${to}.json`, JSON.stringify(paper), { mode: 0o600 });
      renameSync(sealed, to);
      for (const f of [to, `${to}.json`]) await this.#s.lock?.(f, true);
      return { name, ...this.#shape(await this.#tidy()) };
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }

  /** Every kept copy is still, bit for bit, what came in. */
  async verify() {
    const wrong: string[] = [];
    const list = this.list();
    for (const p of list) if ((await sha256(join(this.#points, p.name))) !== p.sha256) wrong.push(p.name);
    if (wrong.length) throw new Error(`changed since they were kept: ${wrong.join(", ")}`);
    return { checked: list.length };
  }

  /** A real restoration, away from everything: the newest copy, or `name`. */
  async rehearse(name = this.list().at(-1)?.name) {
    if (!name) throw new Error("there is no copy yet");
    const paper = this.list().find((p) => p.name === name);
    if (!paper) throw new Error("there is no such copy");
    const place = mkdtempSync(join(tmpdir(), "koala-rehearsal-"));
    const began = Date.now();
    try {
      const open = join(place, "open.db");
      await this.#open(join(this.#points, name), open);
      const { before: _, ...found } = restore(open, join(place, "data"));
      if (JSON.stringify(found) !== JSON.stringify(paper.counts)) throw new Error("the restored data isn't what was copied");
      // As the service opens it, and it can be written.
      const db = new Database(join(place, "data"));
      try {
        db.whole(() => db.run("INSERT INTO log VALUES (?, 'rehearsal', 'write', '', '')", Date.now()));
        if (db.all("SELECT 1 FROM equipped e LEFT JOIN owned o USING (uuid, cosmetic) WHERE o.uuid IS NULL").length) throw new Error("somebody wears what they don't own");
      } finally {
        db.close();
      }
      return { name, ...found, seconds: (Date.now() - began) / 1000 };
    } finally {
      rmSync(place, { recursive: true, force: true });
    }
  }

  async accept() {
    const less = this.shrunk().at(-1);
    if (!less) return { accepted: null };
    const paper = `${join(this.#points, less.name)}.json`;
    await this.#s.lock?.(paper, false);
    writeFileSync(paper, JSON.stringify({ ...less, accepted: true }), { mode: 0o600 });
    await this.#s.lock?.(paper, true);
    return { accepted: less.name };
  }

  async #open(sealed: string, to: string): Promise<Counts> {
    await run(["openssl", "cms", "-decrypt", "-binary", "-inform", "DER", "-in", sealed, "-recip", this.#s.cert, "-inkey", this.#s.key, "-out", to]);
    return check(to);
  }

  async #tidy() {
    const list = this.list();
    if (this.shrunk(list).length) return { dropped: 0, early: 0, over: false, shrunk: true, kept: list.length };
    const { keep: kept, drop, early, bytes } = keep(list, this.#s.most);
    for (const p of drop) {
      const file = join(this.#points, p.name);
      for (const f of [file, `${file}.json`]) await this.#s.lock?.(f, false);
      rmSync(file);
      rmSync(`${file}.json`);
    }
    return { dropped: drop.length, early: early.length, over: bytes > this.#s.most, shrunk: false, kept: kept.length };
  }

  /** What somebody has to look at, in words. */
  #shape(t: { dropped: number; early: number; over: boolean; shrunk: boolean; kept: number }) {
    const look: string[] = [];
    if (t.shrunk) look.push("the newest copy holds much less than before; old copies are all kept until you accept it");
    if (t.early) look.push("the space for copies is used up; some old ones went early");
    if (t.over) look.push("the last three days alone are larger than the space for copies");
    return { kept: t.kept, dropped: t.dropped, look };
  }
}

const linux = async (file: string, on: boolean) => run(["chattr", on ? "+i" : "-i", file]);

async function main() {
  const { VAULT_FOLDER: folder = "/var/lib/koala-vault", VAULT_FROM: from, VAULT_GB = "20", VAULT_FREE_GB = "5" } = process.env;
  if (!from) throw new Error("VAULT_FROM is needed: who to fetch from, as user@address");
  const etc = "/etc/koala-vault";
  const vault = new Vault({
    folder, most: Number(VAULT_GB) * 1e9, free: Number(VAULT_FREE_GB) * 1e9, key: `${etc}/vault.key`, cert: `${etc}/vault.crt`, lock: linux,
    fetch: ["ssh", "-T", "-i", `${etc}/fetch`, "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=yes", "-o", `UserKnownHostsFile=${etc}/known_hosts`, "-o", "ConnectTimeout=20", "-o", "ServerAliveInterval=30", from],
  });
  const what = process.argv[2];
  if (what === "list") return vault.list();
  if (what === "accept") return vault.accept();
  // report.sh passes on what these files say.
  const problem = join(folder, `problem-${what}`);
  const noted = async <T extends { look?: string[] }>(work: Promise<T>): Promise<T> => {
    try {
      const done = await work;
      if (done.look?.length) writeFileSync(problem, done.look.join("; "));
      else rmSync(problem, { force: true });
      return done;
    } catch (error) {
      writeFileSync(problem, `${what}: ${error instanceof Error ? error.message : "it failed"}\n`);
      throw error;
    }
  };
  if (what === "fetch") {
    const done = await noted(vault.fetch());
    writeFileSync(join(folder, "backup-good"), String(Date.now()));
    return done;
  }
  if (what === "verify") return noted<{ checked: number; look?: string[] }>(vault.verify());
  if (what === "rehearse") return noted<Awaited<ReturnType<Vault["rehearse"]>> & { look?: string[] }>(vault.rehearse(process.argv[3]));
  throw new Error("fetch | verify | rehearse [copy] | list | accept");
}

if (import.meta.main) {
  main().then((said) => console.log(JSON.stringify(said)), (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
