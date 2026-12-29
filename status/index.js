import { DurableObject } from "cloudflare:workers";
import logo from "../website/public/logo.svg";
import mark from "../website/public/mark.svg";
import { send } from "./alerts.js";
import { news, read, record, setUp, told } from "./history.js";
import { page } from "./page.js";
import { HOSTS, accept, keep, trouble } from "./reports.js";
import { SERVICES, check } from "./services.js";

export class History extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = (query, ...values) => ctx.storage.sql.exec(query, ...values).toArray();
    setUp(this.sql);
  }
  record(results, now) {
    this.ctx.storage.transactionSync(() => record(this.sql, results, now));
  }
  read() {
    return read(this.sql);
  }
  news(now) {
    return [...news(this.sql), ...trouble(this.sql, HOSTS, now)];
  }
  report(said, now) {
    return keep(this.sql, said, now);
  }
  told(items) {
    told(this.sql, items);
  }
}

const history = (env) => env.HISTORY.get(env.HISTORY.idFromName("koala"));
const HEADERS = {
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};
const answer = (body, status, type, seconds) =>
  new Response(body, { status, headers: { ...HEADERS, "Content-Type": `${type}; charset=utf-8`, "Cache-Control": seconds ? `public, max-age=${seconds}` : "no-store" } });

export default {
  async scheduled(event, env) {
    const found = await Promise.all(SERVICES.map(async (s) => [s.id, await check(s)]));
    const kept = history(env);
    await kept.record(Object.fromEntries(found), event.scheduledTime);
    if (!env.DISCORD_WEBHOOK) return;
    const items = await kept.news(event.scheduledTime);
    if (items.length && (await send(env.DISCORD_WEBHOOK.trim(), items))) await kept.told(items);
  },

  async fetch(request, env, ctx) {
    const { pathname, origin } = new URL(request.url);
    if (pathname === "/report" && request.method === "POST") {
      const said = await accept(request, HOSTS, Date.now());
      if (!said) return answer("No.", 403, "text/plain");
      return (await history(env).report(said, Date.now())) ? answer("Heard.", 200, "text/plain") : answer("Older than the last one.", 409, "text/plain");
    }
    if (request.method !== "GET" && request.method !== "HEAD") return answer("Only GET works here.", 405, "text/plain");
    if (pathname === "/mark.svg") return answer(mark, 200, "image/svg+xml", 86400);
    if (pathname !== "/") return answer("Nothing here. The status page is at /", 404, "text/plain");

    // Many visitors at once, as during an outage, share one answer for 20 seconds.
    const key = new Request(`${origin}/`);
    const kept = await caches.default.match(key);
    if (kept) return kept;
    try {
      const fresh = answer(page(await history(env).read(), Date.now(), logo), 200, "text/html", 20);
      ctx.waitUntil(caches.default.put(key, fresh.clone()));
      return fresh;
    } catch (error) {
      console.error(error);
      return answer("The status page can't read its own records right now. Try again in a minute.", 503, "text/plain");
    }
  },
};
