// What the tests of this folder share: signed content, and a service with made-up players.
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after } from "node:test";
import { Content } from "./content.ts";
import { Cosmetics } from "./cosmetics.ts";
import { Database } from "./database.ts";
import { offlineUuid } from "./made.ts";
import { Names } from "./names.ts";
import { makeServer } from "./server.ts";
import { Shop } from "./shop.ts";

export const folder = mkdtempSync(join(tmpdir(), "koala-api-"));
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
export const KEY = publicKey.export({ format: "der", type: "spki" }).subarray(12).toString("base64");
export const hash = (bytes: string) => createHash("sha256").update(bytes).digest("hex");
export const closing: (() => void)[] = [];
after(() => {
  for (const close of closing) close();
  rmSync(folder, { recursive: true, force: true });
});

type Item = { id: string; slot: string; conflicts?: string[]; text?: string };
export const HATS: Item[] = [
  { id: "hat_a", slot: "hat" },
  { id: "hat_b", slot: "hat" },
  { id: "wings_a", slot: "wings", conflicts: ["cape"] },
  { id: "cape_a", slot: "cape" },
];

/** What the store's tests sell, and the hats. */
export const BUDDY: Item = { id: "koala_buddy", slot: "shoulder", text: JSON.stringify({ id: "koala_buddy", slot: "shoulder", parts: [{}] }) };
/** Its other shoulder's. */
export const LEFT: Item = { id: "koala_buddy_left", slot: "shoulder", text: JSON.stringify({ id: "koala_buddy_left", slot: "shoulder", parts: [{}] }) };
export const SOLD = { id: "koala_buddy", kind: "cosmetic", name: "Koala Buddy", category: "shoulder_pets", cosmetics: ["koala_buddy"], state: "available", price: { LEAVES: 1000 } as Record<string, number>, giftable: true };

/** Releases `items` as list `revision` in folder `name`, as `koala content release` does. */
export function release(name: string, revision: number, items: Item[], change: (list: any) => void = () => {}, more: object[] = [], flags?: Record<string, boolean>) {
  const place = join(folder, name);
  mkdirSync(join(place, "objects"), { recursive: true });
  const put = (kind: string, id: string, text: string) => {
    writeFileSync(join(place, "objects", hash(text)), text);
    return { kind, id, sha256: hash(text), size: text.length, reads: 1 };
  };
  const files = items.map((i) => put("item", i.id, i.text ?? `the file of ${i.id}`));
  const cosmetics = items.map((i, n) => ({ id: i.id, name: i.id.toUpperCase(), description: "", slot: i.slot, conflicts: i.conflicts ?? [], hash: files[n].sha256 }));
  const products = [{ id: "bundle", kind: "bundle", name: "Both", category: "c", cosmetics: ["hat_a", "wings_a"] }, ...more];
  if (flags) files.push(put("flags", "all", JSON.stringify({ format: 1, flags })));
  files.push(put("catalogue", "store", JSON.stringify({ cosmetics, products })));
  const list = { format: 1, product: "koala-content", channel: "test", revision, issued: 1, files, withdrawn: [] as string[] };
  change(list);
  const text = Buffer.from(JSON.stringify(list));
  const signature = sign(null, Buffer.concat([Buffer.from("koala client content index 1\n"), text]), privateKey).toString("base64");
  writeFileSync(join(place, "content.index"), Buffer.concat([Buffer.from(`${signature}\n`), text]));
  return place;
}

export async function service(name: string, data: string | null = null) {
  const place = release(name, 1, HATS);
  const content = new Content(place, KEY, "test");
  await content.look();
  const db = new Database(data);
  const cosmetics = new Cosmetics(content, db);
  const shop = new Shop(db, cosmetics, new Names(MADE));
  const server = makeServer(cosmetics, { key: "k", content: place }, shop);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  let open = true;
  const stop = () => {
    if (!open) return;
    open = false;
    cosmetics.close();
    db.close();
    server.close();
    server.closeAllConnections();
  };
  closing.push(stop);
  const ask = async (method: string, path: string, body?: unknown, session?: string) => {
    const res = await fetch(base + path, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: { ...(session && { Authorization: `Bearer ${session}` }), "X-Koala-Dev-Key": "k" },
    });
    return { status: res.status, body: (await res.json().catch(() => null)) as any };
  };
  const signIn = async (player: string) => (await ask("POST", "/v1/dev/session", { name: player })).body.session as string;
  return { place, content, cosmetics, db, shop, wallet: shop.wallet, ownership: cosmetics.ownership, stop, base, ask, signIn };
}

export const MADE = ["Alex", "Steve", "Efe", "Zuri"];
export const ALEX = offlineUuid("Alex");
export const STEVE = offlineUuid("Steve");
