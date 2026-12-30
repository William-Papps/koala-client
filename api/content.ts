// The released content (cosmetics' files and the catalogue), as every game reads it: a signed list
// and files named by their SHA-256, from any web server or, for development, a folder. What isn't
// signed isn't taken, so whoever can write to that server can't give players anything.
// Made by `koala content` (docs/content.md beside the game's source).
import { createHash, createPublicKey, verify, type KeyObject } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const DOMAIN = Buffer.from("koala client content index 1\n");
const MAX_LIST = 2 << 20;
const MAX_FILE = 8 << 20;
const HASH = /^[0-9a-f]{64}$/;

export type Cosmetic = { id: string; name: string; description: string; slot: string; conflicts: string[]; hash: string };
type Times = { from?: string | null; until?: string | null };
export type Product = {
  id: string; name: string; cosmetics?: string[]; state?: string; price?: Record<string, number> | null; giftable?: boolean;
  discount?: (Times & { percent: number }) | null; limited?: (Times & { supply?: number | null }) | null;
};
type File = { kind: string; id: string; sha256: string; size: number; reads?: number; from?: number; until?: number };
type List = { format: number; product: string; channel: string; revision: number; files: File[]; withdrawn?: string[] };

/** An Ed25519 public key as the game has it: 32 bytes in base64. */
export function publicKey(base64: string): KeyObject {
  const raw = Buffer.from(base64, "base64");
  if (raw.length !== 32) throw new Error("the content key isn't a 32-byte key");
  return createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), raw]), format: "der", type: "spki" });
}

/** Whether it is `from` or later and not yet `until`. The same reading as the game's (koala-publish checks the form). */
export function during({ from, until }: Times, now = Date.now()): boolean {
  const at = (t: string) => Date.parse(t.includes("T") && !t.endsWith("Z") ? `${t}Z` : t);
  return (!from || at(from) <= now) && (!until || now < at(until));
}

/** The file `id` is now. */
function newest(files: File[], withdrawn: Set<string>, kind: string, id: string): File | undefined {
  const now = Date.now() / 1000;
  return files
    .filter((f) => f.kind === kind && f.id === id && !withdrawn.has(f.sha256) && (f.from ?? 0) <= now && now < (f.until ?? Infinity))
    .sort((a, b) => (b.reads ?? 0) - (a.reads ?? 0) || (b.from ?? 0) - (a.from ?? 0))[0];
}

export class Content {
  revision = 0;
  cosmetics = new Map<string, Cosmetic>();
  products = new Map<string, Product>();
  /** The catalogue as it was released. */
  catalogue: Buffer | null = null;
  /** For a tool whose answer a program reads. */
  quiet = false;
  problem: string | null = null;
  onChange = () => {};
  #flags: Record<string, boolean> = {};
  /** Item files that were read, and whether each was right. */
  #read = new Map<string, boolean>();
  #files: File[] = [];
  #withdrawn = new Set<string>();
  #tag: string | null = null;
  #timer: NodeJS.Timeout | undefined;
  readonly #from: string;
  readonly #key: KeyObject;
  readonly #channel: string;

  /** `from`: an https address, or a folder of this computer. */
  constructor(from: string, key: string, channel = "stable") {
    this.#from = from;
    this.#key = publicKey(key);
    this.#channel = channel;
  }

  /** Looks now, then every minute (a folder: every second). */
  async start(): Promise<void> {
    await this.look();
    const again = async () => {
      await this.look();
      this.#timer = setTimeout(again, this.#remote ? 60_000 : 1000).unref();
    };
    this.#timer = setTimeout(again, 1000).unref();
  }

  stop() {
    clearTimeout(this.#timer);
  }

  get #remote() {
    return /^https?:/.test(this.#from);
  }

  /** `name`'s bytes; null: the same as last time. */
  async #get(name: string, limit: number, list = false): Promise<Buffer | null> {
    if (!this.#remote) return readFile(join(this.#from, name));
    const headers: Record<string, string> = list && this.#tag ? { "If-None-Match": this.#tag } : {};
    const res = await fetch(`${this.#from.replace(/\/+$/, "")}/${name}`, { headers, signal: AbortSignal.timeout(15_000) });
    if (res.status === 304) return null;
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    const parts: Uint8Array[] = [];
    let length = 0;
    for await (const part of res.body) {
      length += part.length;
      if (length > limit) throw new Error("too long");
      parts.push(part);
    }
    if (list) this.#tag = res.headers.get("etag");
    return Buffer.concat(parts);
  }

  /** Looks for a newer list; what is here stays when that fails. */
  async look(): Promise<void> {
    try {
      const bytes = await this.#get("content.index", MAX_LIST, true);
      if (bytes) await this.#take(bytes);
      this.problem = null;
    } catch (error) {
      const why = error instanceof Error ? error.message : "unknown";
      if (why !== this.problem) console.error("content:", why);
      this.problem = why;
      this.#tag = null;
    }
  }

  async #take(bytes: Buffer): Promise<void> {
    const end = bytes.indexOf(10);
    if (end < 0 || end > 1024) throw new Error("the list has no signature");
    const text = bytes.subarray(end + 1);
    const signed = Buffer.concat([DOMAIN, text]);
    const good = bytes.subarray(0, end).toString().split(/\s+/).some((s) => {
      const signature = Buffer.from(s, "base64");
      return signature.length === 64 && verify(null, signed, this.#key, signature);
    });
    if (!good) throw new Error("the list isn't signed by Koala Client");
    const list = JSON.parse(text.toString()) as List;
    if (list.format !== 1 || list.product !== "koala-content" || list.channel !== this.#channel) throw new Error("the list is for something else");
    if (list.revision < this.revision) throw new Error(`list ${list.revision} is older than ${this.revision}`);
    if (list.revision === this.revision) return;

    const files = list.files.filter((f) => HASH.test(f.sha256));
    const withdrawn = new Set(list.withdrawn ?? []);
    const file = newest(files, withdrawn, "catalogue", "store");
    const catalogue = file && (await this.#object(file.sha256));
    const read = catalogue ? JSON.parse(catalogue.toString()) : {};
    const switches = newest(files, withdrawn, "flags", "all");
    const flags = switches ? JSON.parse((await this.#object(switches.sha256)).toString()).flags : {};
    // All of it is here: from now on the new list is the one.
    [this.#files, this.#withdrawn] = [files, withdrawn];
    this.cosmetics = new Map((read.cosmetics ?? []).map((c: Cosmetic) => [c.id, { ...c, conflicts: c.conflicts ?? [] }]));
    this.products = new Map((read.products ?? []).map((p: Product) => [p.id, p]));
    this.catalogue = catalogue ?? null;
    this.#flags = flags ?? {};
    this.revision = list.revision;
    if (!this.quiet) console.log(`content: list ${list.revision}, ${this.cosmetics.size} cosmetics`);
    this.onChange();
  }

  /** The SHA-256 of cosmetic `id`'s file now; undefined when there is none to show. */
  item(id: string): string | undefined {
    return newest(this.#files, this.#withdrawn, "item", id)?.sha256;
  }

  /** One of the content's switches; on when nothing is said about it. */
  on(flag: string): boolean {
    return this.#flags[flag] !== false;
  }

  /** Whether cosmetic `id` is really there: listed, its file complete, and an item of that name and slot. */
  async ready(id: string): Promise<boolean> {
    const about = this.cosmetics.get(id);
    const hash = this.item(id);
    if (!about || !hash) return false;
    const known = this.#read.get(hash);
    if (known !== undefined) return known;
    let bytes: Buffer;
    try {
      bytes = await this.#object(hash);
    } catch {
      // It may come: asked again the next time.
      return false;
    }
    let right = false;
    try {
      const item = JSON.parse(bytes.toString());
      right = item.id === id && item.slot === about.slot && Array.isArray(item.parts) && item.parts.length > 0;
    } catch {}
    this.#read.set(hash, right);
    return right;
  }

  async #object(hash: string): Promise<Buffer> {
    const bytes = (await this.#get(`objects/${hash}`, MAX_FILE)) as Buffer;
    if (createHash("sha256").update(bytes).digest("hex") !== hash) throw new Error(`${hash} is another file`);
    return bytes;
  }

  /** A listed item file, for a client without the content list (development). */
  async itemFile(id: string, hash: string): Promise<Buffer | null> {
    if (this.item(id) !== hash) return null;
    return this.#object(hash).catch(() => null);
  }
}
