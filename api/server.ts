// The player service: which of the players near you use Koala Client (website/lib/presence.ts), and
// who owns (ownership.ts) and wears (cosmetics.ts) which cosmetics of the released content (content.ts),
// and the store and its Leaves (shop.ts, wallet.ts).
// It listens on the machine's own address only, where the Cloudflare Tunnel on the same machine
// reaches it. Run with: node api/server.ts [port]
//
//   KOALA_CONTENT       where the released content is: an https address (or, for development, a folder)
//   KOALA_CONTENT_KEY   the public key it is signed with (KOALA_CONTENT_CHANNEL: "stable" if not set)
//   KOALA_API_DATA      the folder who owns what is kept in
//
// Without them it does what it did before there were cosmetics: nobody wears anything.
//
// `--dev` lets anybody who knows KOALA_DEV_KEY be any made-up player, and serves the content folder
// under /content/. It is for a computer nobody else reaches, and refuses to run as a service. It also
// refuses the real players' data: that is marked as such, and a development service's as its own.
// KOALA_DEV_PLAYERS: the made-up players a gift can go to by name, with commas.
import { createHash, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer, type ServerResponse } from "node:http";
import { join } from "node:path";
import { finish, onSignIn, playing, presence, read, sessionOf, signedInAs, start, worn } from "../website/lib/presence.ts";
import { Content } from "./content.ts";
import { backUp } from "./backup.ts";
import { Cosmetics, MAX_ASKED, MAX_WATCHED } from "./cosmetics.ts";
import { Database } from "./database.ts";
import { offlineUuid } from "./made.ts";
import { Names } from "./names.ts";
import { Refused } from "./ownership.ts";
import { Shop } from "./shop.ts";

/** More than the service reads, so that it gives its own answer to a body that is too long. */
const MAX_BODY = 8192;
/** A watch names up to 512 players. */
const MAX_WATCH_BODY = 24_000;
const HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const DAY = 24 * 3600_000;

type Say = { status: number; text: string | Buffer; headers?: Record<string, string> };
type Dev = { key: string; content: string };
const say = (status: number, body: unknown): Say => ({ status, text: JSON.stringify(body) });

/** The store's requests, all but the first an account's own. Which account is the session's to say, never the body's. */
async function shopping(method: string, path: string, request: Request, shop: Shop, cosmetics: Cosmetics): Promise<Say | null> {
  const right = { "/v1/store": "GET", "/v1/history": "GET", "/v1/orders": "POST", "/v1/gifts/recipient": "POST", "/v1/rewards/claim": "POST", "/v1/notices/seen": "POST" }[path];
  if (!right) return null;
  if (method !== right) return say(405, { error: `use ${right}` });
  if (path === "/v1/store") return say(200, await shop.store());
  const uuid = signedInAs(request);
  if (!uuid) return say(401, { error: "sign in again" });
  if (path === "/v1/history") return say(200, shop.history(uuid));
  const body = await read(request);
  if (!body) return say(400, { error: "bad request" });
  if (path === "/v1/gifts/recipient") return say(200, await shop.recipient(uuid, body));
  let done: object = {};
  if (path === "/v1/orders") done = await shop.order(uuid, body);
  if (path === "/v1/rewards/claim") done = { reward: await shop.rewards.claim(body.reward, uuid) };
  if (path === "/v1/notices/seen") shop.seen(uuid, body.ids);
  return say(200, { ...done, me: cosmetics.me(uuid) });
}

const uuids = (list: unknown, most: number): string[] | null =>
  Array.isArray(list) && list.length <= most && list.every((u) => typeof u === "string") ? list.map((u) => u.replaceAll("-", "").toLowerCase()).filter((u) => /^[0-9a-f]{32}$/.test(u)) : null;

async function cosmetic(method: string, path: string, query: URLSearchParams, request: Request, cosmetics: Cosmetics, gone: AbortSignal): Promise<Say | null> {
  const { content } = cosmetics;
  if (path === "/v1/worn" || path === "/v1/watch") {
    if (method !== "POST") return say(405, { error: "use POST" });
    const body = await read(request, MAX_WATCH_BODY);
    const players = uuids(body?.players, path === "/v1/worn" ? MAX_ASKED : MAX_WATCHED);
    if (!players) return say(400, { error: "bad request" });
    if (path === "/v1/worn") return say(200, { ...cosmetics.worn(players), horizon: playing(players) });
    const since = body?.since;
    if (!Number.isSafeInteger(since) || (since as number) < 0) return say(400, { error: "bad request" });
    return say(200, await cosmetics.watch(players, since as number, gone));
  }
  if (path === "/v1/catalogue") {
    if (method !== "GET") return say(405, { error: "use GET" });
    if (!content.catalogue) return say(503, { error: "nothing released" });
    return { status: 200, text: content.catalogue, headers: { "Cache-Control": "public, max-age=60" } };
  }
  const file = /^\/v1\/items\/([a-z0-9_]{1,64})$/.exec(path)?.[1];
  if (file) {
    if (method !== "GET") return say(405, { error: "use GET" });
    const bytes = await content.itemFile(file, query.get("hash") ?? "");
    if (!bytes) return say(404, { error: "no such file" });
    // Named by its hash: it never changes.
    return { status: 200, text: bytes, headers: { "Cache-Control": "public, max-age=31536000, immutable" } };
  }
  const own = { "/v1/me": "GET", "/v1/equipped": "PUT", "/v1/visible": "PUT" }[path];
  if (!own) return null;
  if (method !== own) return say(405, { error: `use ${own}` });
  const uuid = signedInAs(request);
  if (!uuid) return say(401, { error: "sign in again" });
  if (path === "/v1/me") return say(200, cosmetics.me(uuid));
  const body = await read(request);
  if (!body) return say(400, { error: "bad request" });
  return say(200, path === "/v1/equipped" ? cosmetics.equip(uuid, body.slot, body.item) : cosmetics.setVisible(uuid, body.visible));
}

const PRESENCE = new Map<string, (request: Request) => Response | Promise<Response>>([
  ["/v1/auth/start", () => start()],
  ["/v1/auth/finish", (request) => finish(request)],
  ["/v1/presence", (request) => presence(request)],
  ["/v1/worn", (request) => worn(request)],
]);

async function development(path: string, request: Request, dev: Dev, cosmetics: Cosmetics): Promise<Say | null> {
  if (path === "/v1/dev/session") {
    const hash = (text: string) => createHash("sha256").update(text).digest();
    if (!timingSafeEqual(hash(request.headers.get("x-koala-dev-key") ?? ""), hash(dev.key))) return say(403, { error: "wrong key" });
    const name = (await read(request))?.name;
    if (typeof name !== "string" || !/^\w{1,16}$/.test(name)) return say(400, { error: "bad name" });
    const uuid = offlineUuid(name);
    cosmetics.ownership.signedIn(uuid, name);
    return say(200, sessionOf(uuid));
  }
  const file = /^\/content\/(content\.index|objects\/[0-9a-f]{64})$/.exec(path)?.[1];
  if (!file) return null;
  const bytes = await readFile(join(dev.content, file)).catch(() => null);
  if (!bytes) return say(404, { error: "no such file" });
  const etag = `"${createHash("sha256").update(bytes).digest("hex")}"`;
  if (request.headers.get("if-none-match") === etag) return { status: 304, text: "", headers: { ETag: etag } };
  return { status: 200, text: bytes, headers: { ETag: etag, "Content-Type": "application/octet-stream" } };
}

export function makeServer(cosmetics?: Cosmetics, dev?: Dev, shop?: Shop) {
  const server = createServer(async (req, res) => {
    const gone = new AbortController();
    res.on("close", () => gone.abort());
    const reply = async (): Promise<Say> => {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      const path = url.pathname;
      const method = req.method ?? "GET";
      if (path === "/healthz" || path === "/v1/health") return say(200, { ok: true, ...(cosmetics && { content: cosmetics.content.revision }) });

      const parts: Buffer[] = [];
      let length = 0;
      for await (const part of req) {
        length += part.length;
        if (length > (path === "/v1/watch" ? MAX_WATCH_BODY : MAX_BODY)) return say(413, { error: "too long" });
        parts.push(part);
      }
      const headers: Record<string, string> = {};
      for (const name of ["authorization", "x-koala-dev-key", "if-none-match"]) {
        const value = req.headers[name];
        if (typeof value === "string") headers[name] = value;
      }
      const request = new Request(`http://127.0.0.1${path}`, method === "GET" || method === "HEAD" ? { method, headers } : { method, body: Buffer.concat(parts), headers });
      const other = cosmetics && ((dev && (await development(path, request, dev, cosmetics))) ?? (shop && (await shopping(method, path, request, shop, cosmetics))) ?? (await cosmetic(method, path, url.searchParams, request, cosmetics, gone.signal)));
      if (other) return other;
      const route = PRESENCE.get(path);
      if (!route) return say(404, { error: "not found" });
      if (method !== "POST") return say(405, { error: "use POST" });
      const answer = await route(request);
      return { status: answer.status, text: await answer.text() };
    };
    let answer: Say;
    try {
      answer = await reply();
    } catch (error) {
      if (error instanceof Refused) {
        answer = say(error.status, { error: error.message, ...(error.code && { code: error.code }) });
      } else {
        // Only the kind of error: never an address, a name or a session.
        console.error("request failed:", error instanceof Error ? error.name : "unknown");
        answer = say(500, { error: "went wrong" });
      }
    }
    send(res, answer, req.complete);
    if (dev && req.url !== "/healthz") console.log(req.method, req.url, answer.status, answer.text.length);
  });
  server.requestTimeout = 10_000;
  server.headersTimeout = 5_000;
  // Each player in a world with others keeps one watch open.
  server.maxConnections = 5000;
  return server;
}

function send(res: ServerResponse, answer: Say, complete: boolean) {
  if (res.destroyed) return;
  if (!complete) res.setHeader("Connection", "close");
  res.writeHead(answer.status, { ...HEADERS, ...answer.headers }).end(answer.text);
}

async function main() {
  const { KOALA_CONTENT, KOALA_CONTENT_KEY, KOALA_CONTENT_CHANNEL, KOALA_API_DATA, KOALA_DEV_KEY, KOALA_DEV_PLAYERS, INVOCATION_ID } = process.env;
  const args = process.argv.slice(2);
  const developing = args.includes("--dev");
  if (developing && (INVOCATION_ID || !KOALA_DEV_KEY || !KOALA_CONTENT)) throw new Error("--dev needs KOALA_DEV_KEY and KOALA_CONTENT, and never runs as a service");
  let cosmetics: Cosmetics | undefined;
  let db: Database | undefined;
  let shop: Shop | undefined;
  if (KOALA_CONTENT && KOALA_CONTENT_KEY) {
    if (!KOALA_API_DATA && !developing) throw new Error("KOALA_API_DATA is missing: who owns what would be forgotten");
    const content = new Content(KOALA_CONTENT, KOALA_CONTENT_KEY, KOALA_CONTENT_CHANNEL);
    db = new Database(KOALA_API_DATA ?? null, developing ? "development" : "production");
    const kept = new Cosmetics(content, db);
    cosmetics = kept;
    const books = new Shop(db, kept, new Names(developing ? KOALA_DEV_PLAYERS?.split(",") : []));
    shop = books;
    onSignIn((uuid, name) => kept.ownership.signedIn(uuid, name));
    await content.start();
    const copy = () => {
      for (const wrong of books.wallet.reconcile()) console.error("THE BOOKS DON'T ADD UP:", wrong);
      try {
        if (KOALA_API_DATA) backUp(KOALA_API_DATA);
      } catch (error) {
        console.error("backup failed:", error instanceof Error ? error.message : "unknown");
      }
    };
    copy();
    setInterval(copy, DAY).unref();
  }
  const port = Number(args.find((a) => /^\d+$/.test(a)) ?? 8788);
  const dev = developing && KOALA_DEV_KEY && KOALA_CONTENT ? { key: KOALA_DEV_KEY, content: KOALA_CONTENT } : undefined;
  const server = makeServer(cosmetics, dev, shop).listen(port, "127.0.0.1", () => console.log(`player service ready on 127.0.0.1:${port}${dev ? " (development)" : ""}`));
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.on(signal, () => {
      server.close(() => process.exit(0));
      cosmetics?.content.stop();
      cosmetics?.close();
      db?.close();
      server.closeIdleConnections();
    });
  }
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
