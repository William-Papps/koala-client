// The player service: which of the players near you use Koala Client. All it does is in
// website/lib/presence.ts; this puts it on the machine's own address, where only the Cloudflare
// Tunnel on the same machine can reach it. Run with: node api/server.ts [port]
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { finish, presence, start, worn } from "../website/lib/presence.ts";

const ROUTES = new Map<string, (request: Request) => Response | Promise<Response>>([
  ["/v1/auth/start", () => start()],
  ["/v1/auth/finish", (request) => finish(request)],
  ["/v1/presence", (request) => presence(request)],
  ["/v1/worn", (request) => worn(request)],
]);
/** More than the service reads (4096), so that it gives its own answer to a body that is too long. */
const MAX_BODY = 8192;
const HEADERS = { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

const say = (status: number, body: unknown) => ({ status, text: JSON.stringify(body) });

export function makeServer() {
  const server = createServer(async (req, res) => {
    const reply = async () => {
      const path = (req.url ?? "").split("?")[0];
      if (path === "/healthz") return say(200, { ok: true });
      const route = ROUTES.get(path);
      if (!route) return say(404, { error: "not found" });
      if (req.method !== "POST") return say(405, { error: "use POST" });

      const parts: Buffer[] = [];
      let length = 0;
      for await (const part of req) {
        length += part.length;
        if (length > MAX_BODY) return say(413, { error: "too long" });
        parts.push(part);
      }
      const headers: Record<string, string> = req.headers.authorization ? { authorization: req.headers.authorization } : {};
      const answer = await route(new Request(`http://127.0.0.1${path}`, { method: "POST", body: Buffer.concat(parts), headers }));
      return { status: answer.status, text: await answer.text() };
    };
    let answer;
    try {
      answer = await reply();
    } catch (error) {
      // Only the kind of error: never an address, a name or a session.
      console.error("request failed:", error instanceof Error ? error.name : "unknown");
      answer = say(500, { error: "went wrong" });
    }
    if (res.destroyed) return;
    if (!req.complete) res.setHeader("Connection", "close");
    res.writeHead(answer.status, HEADERS).end(answer.text);
  });
  server.requestTimeout = 10_000;
  server.headersTimeout = 5_000;
  server.maxConnections = 500;
  return server;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const port = Number(process.argv[2] ?? 8788);
  const server = makeServer().listen(port, "127.0.0.1", () => console.log(`player service ready on 127.0.0.1:${port}`));
  for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.close(() => process.exit(0)));
}
