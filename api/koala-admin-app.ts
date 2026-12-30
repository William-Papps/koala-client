// Koala Admin: a window for this computer, over the same code as `koala-admin`.
//
//   node api/koala-admin-app.ts [--no-window]
//
// It listens on 127.0.0.1 only, at a port of its own each time, and answers only a page that has the
// word it was started with. It knows nothing itself: each click is a command of koala-admin.ts, so
// its checks and its record are the ones that count. A change is first tried on a copy and shown;
// "Yes" then does exactly what was shown, once. It ends with its window.
import { spawn } from "node:child_process";
import { randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { type Answer, where, whoami, Wrong } from "./koala-admin.ts";
import type { Environment } from "./database.ts";
import { Refused } from "./ownership.ts";

const HERE = import.meta.dirname;
const TICKET_MS = 10 * 60_000;
const MOST = 100_000;

/** Runs a command of koala-admin; the tests put their own data behind it. */
export type Run = (list: string[], environment: Environment) => Promise<Answer>;
/** The real players' data is on the service's machine; the test store is on this computer. */
const both: Run = (list, environment) => where(environment, ["--env", environment, "--operator", whoami(), ...list], "");

const text = (v: unknown, most = 200) => {
  if (typeof v !== "string" || !v.trim() || v.length > most) throw new Wrong("Something is missing.");
  // What is typed is always a value here, never an option.
  if (v.trim().startsWith("-")) throw new Wrong("That can't begin with a dash.");
  return v.trim();
};

/** What the page may ask to be changed, and the command it is. */
const CHANGES: Record<string, (b: Record<string, unknown>) => string[]> = {
  give: (b) => ["leaves", "grant", text(b.player), text(b.amount, 14)],
  take: (b) => ["leaves", "remove", text(b.player), text(b.amount, 14)],
  giveItem: (b) => ["cosmetic", "grant", text(b.player), text(b.item)],
  takeItem: (b) => ["cosmetic", "revoke", text(b.player), text(b.item)],
  award: (b) => ["beta", "award", text(b.player), "--discord", text(b.discord, 20), "--ticket", text(b.ticket, 80), "--code", text(b.code, 20)],
  unaward: (b) => ["beta", "undo", text(b.player)],
  allowBeta: (b) => ["beta", "grant", text(b.player)],
  stopBeta: (b) => ["beta", "revoke", text(b.player)],
  undo: (b) => ["reverse", text(b.id)],
  sell: (b) => ["store", "enable", text(b.item)],
  stopSelling: (b) => ["store", "disable", text(b.item)],
};

const FILES: Record<string, [string, string]> = {
  "/": ["koala-admin-app.html", "text/html; charset=utf-8"],
  "/app.js": ["koala-admin-app.js", "text/javascript; charset=utf-8"],
  "/app.css": ["koala-admin-app.css", "text/css; charset=utf-8"],
  "/mark.svg": ["../website/public/mark.svg", "image/svg+xml"],
  "/regular.ttf": ["../website/public/fonts/Geist-Regular.ttf", "font/ttf"],
  "/medium.ttf": ["../website/public/fonts/Geist-Medium.ttf", "font/ttf"],
  "/bold.ttf": ["../website/public/fonts/Geist-SemiBold.ttf", "font/ttf"],
};

const HEADERS = {
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' https://textures.minecraft.net; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export function makeApp(run: Run = both, onAlone: () => void = () => {}) {
  const word = randomBytes(24).toString("base64url");
  const tickets = new Map<string, { list: string[]; until: number; where: Environment }>();
  let windows = 0;

  const known = (said: unknown) => typeof said === "string" && said.length === word.length && timingSafeEqual(Buffer.from(said), Buffer.from(word));

  /** Which data the page means. It says so each time, and a ticket keeps the one it was shown for. */
  const of = (b: Record<string, unknown>): Environment => {
    if (b.env !== "production" && b.env !== "development") throw new Wrong("Real players or the test store?");
    return b.env;
  };

  const does: Record<string, (b: Record<string, unknown>) => Promise<unknown>> = {
    players: async (b) => (await run(["player", "list"], of(b))).data,
    player: async (b) => {
      const who = text(b.player);
      const about = (await run(["player", "inspect", who], of(b))).data as { uuid: string };
      const { transactions } = (await run(["transactions", about.uuid], of(b))).data as { transactions: unknown[] };
      const { claims } = (await run(["beta", "check", about.uuid], of(b))).data as { claims: unknown[] };
      return { ...about, transactions: transactions.slice(0, 200), claims };
    },
    store: async (b) => (await run(["store", "list"], of(b))).data,
    activity: async (b) => (await run(["audit"], of(b))).data,
    books: async (b) => ({ text: (await run(["reconcile"], of(b))).text }),
    /** Tries a change on a copy. The ticket stands for exactly this change, for the account that is shown. */
    try: async (b) => {
      const make = Object.hasOwn(CHANGES, String(b.what)) ? CHANGES[String(b.what)] : undefined;
      if (!make) throw new Wrong("There is no such button.");
      const list = [...make(b), "--reason", text(b.reason), ...(b.again === true ? ["--again"] : [])];
      const tried = await run([...list, "--dry-run"], of(b));
      if (tried.nothing) return { nothing: true, text: tried.text, data: tried.data };
      const ticket = randomUUID();
      for (const [id, t] of tickets) if (t.until < Date.now()) tickets.delete(id);
      tickets.set(ticket, { list: [...list, "--key", ticket, ...(tried.expect ? ["--expect", tried.expect] : [])], until: Date.now() + TICKET_MS, where: of(b) });
      return { ticket, text: tried.text, data: tried.data };
    },
    do: async (b) => {
      const id = String(b.ticket);
      const ticket = tickets.get(id);
      // Taken out at once: two quick clicks are one change.
      tickets.delete(id);
      if (!ticket || ticket.until < Date.now()) throw new Wrong("That was done already, or shown too long ago. Look at the player again.");
      const done = await run([...ticket.list, "--yes"], ticket.where);
      return { text: done.text, data: done.data };
    },
  };

  const send = (res: ServerResponse, status: number, type: string, body: string | Buffer) => res.writeHead(status, { ...HEADERS, "Content-Type": type }).end(body);
  const json = (res: ServerResponse, status: number, body: unknown) => send(res, status, "application/json", JSON.stringify(body));

  async function answer(req: IncomingMessage, res: ServerResponse) {
    const { port } = server.address() as AddressInfo;
    const at = `127.0.0.1:${port}`;
    // Another website that points a name of its own at this computer comes with that name.
    if (req.headers.host !== at || (req.headers.origin !== undefined && req.headers.origin !== `http://${at}`)) return json(res, 403, { error: "Not from here." });
    const path = req.url ?? "/";
    if (req.method === "GET" && Object.hasOwn(FILES, path)) return send(res, 200, FILES[path][1], readFileSync(join(HERE, FILES[path][0])));
    if (req.method !== "POST" || !path.startsWith("/do/")) return json(res, 404, { error: "Nothing here." });
    if (!known(req.headers["x-koala-admin"])) return json(res, 403, { error: "This window is an old one. Close it and open Koala Admin again." });
    if (path === "/do/open") {
      // Stays open as long as the window: when the last one is gone, so is the app.
      windows++;
      res.writeHead(200, { ...HEADERS, "Content-Type": "text/plain" }).write(" ");
      return void res.on("close", () => {
        if (--windows === 0) setTimeout(() => windows === 0 && onAlone(), 3000).unref();
      });
    }
    const make = path.slice(4);
    if (!Object.hasOwn(does, make)) return json(res, 404, { error: "Nothing here." });
    let body = "";
    for await (const part of req) if ((body += part).length > MOST) return json(res, 413, { error: "Too much." });
    try {
      json(res, 200, await does[make](JSON.parse(body || "{}")));
    } catch (error) {
      const mine = error instanceof Wrong || error instanceof Refused;
      if (!mine) console.error(error);
      const said = mine ? error.message : "That didn't work. Nothing was changed that isn't shown.";
      json(res, 400, { error: said, again: said.includes("--again") });
    }
  }

  const server = createServer((req, res) => void answer(req, res).catch((error) => (console.error(error), res.destroy())));
  return { server, word };
}

/** Edge without tabs and address bar; else the usual browser. */
function show(address: string) {
  const edge = [process.env["ProgramFiles(x86)"], process.env.ProgramFiles].map((p) => join(p ?? "", "Microsoft/Edge/Application/msedge.exe")).find(existsSync);
  const [program, list] = edge ? [edge, [`--app=${address}`, "--window-size=1120,800", "--no-first-run"]] : ["explorer.exe", [address]];
  spawn(program, list, { detached: true, stdio: "ignore" }).unref();
}

if (import.meta.main) {
  const { server, word } = makeApp(both, () => process.exit(0));
  server.listen(0, "127.0.0.1", () => {
    const address = `http://127.0.0.1:${(server.address() as AddressInfo).port}/#${word}`;
    if (process.argv.includes("--no-window")) console.log(address);
    else show(address);
  });
  // Nobody ever came: the browser didn't start.
  const nobody = setInterval(() => server.getConnections((_, n) => n === 0 && process.exit(1)), 60_000);
  nobody.unref();
}
