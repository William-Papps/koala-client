// Visits a running copy of the site: every page, link, picture and script it can reach, and the headers.
// node scripts/check-site.mjs [https://koalaclient.net]
import { readFileSync } from "node:fs";

const base = new URL(process.argv[2] ?? "https://koalaclient.net");
const live = base.protocol === "https:";
const errors = [];
const expect = (ok, text) => {
  if (!ok) errors.push(text);
};
const get = (url, options) => fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20_000), ...options });

const nav = JSON.parse(readFileSync(new URL("../content/docs/nav.json", import.meta.url), "utf8"));
const docs = nav.flatMap((g) => g.pages).map((slug) => (slug === "index" ? "/docs" : `/docs/${slug}`));
const queue = ["/", "/download", "/changelog", "/docs-index.json", ...docs];
const seen = new Set(queue);
const pages = new Map();
const anchors = [];
const outside = new Set();

for (const path of queue) {
  const res = await get(new URL(path, base));
  const type = res.headers.get("content-type") ?? "";
  const body = await res.text();
  expect(res.status === 200, `${path}: ${res.status}`);
  for (const [name, part] of Object.entries({ "x-content-type-options": "nosniff", "x-frame-options": "DENY", "content-security-policy": "default-src 'self'", "strict-transport-security": "max-age" })) {
    expect(res.headers.get(name)?.includes(part), `${path}: no ${name}`);
  }
  if (path.startsWith("/_next/static/")) expect(res.headers.get("cache-control")?.includes("immutable"), `${path}: not kept by browsers`);
  if (!type.startsWith("text/html")) continue;

  pages.set(path, body);
  expect(!/localhost|127\.0\.0\.1/.test(body), `${path}: names localhost`);
  expect(!body.includes("can&#x27;t be loaded right now"), `${path}: the change log is empty`);
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(body)?.[1];
  expect(canonical?.startsWith("https://koalaclient.net"), `${path}: canonical is ${canonical}`);
  for (const [, , found] of body.matchAll(/\s(href|src)="([^"]+)"/g)) {
    let url = new URL(found.replaceAll("&amp;", "&"), new URL(path, base));
    if (url.host === "koalaclient.net") url = new URL(url.pathname + url.hash, base);
    if (!url.protocol.startsWith("http")) continue;
    if (url.origin !== base.origin) {
      outside.add(url.href);
      continue;
    }
    if (url.hash) anchors.push([path, url.pathname, decodeURIComponent(url.hash.slice(1))]);
    if (seen.has(url.pathname)) continue;
    seen.add(url.pathname);
    queue.push(url.pathname);
  }
}
for (const [from, to, id] of anchors) expect(pages.get(to)?.includes(`id="${id}"`), `${from}: nothing at ${to}#${id}`);

const missing = await get(new URL("/no-such-page", base));
expect(missing.status === 404 && (await missing.text()).includes("nothing on this branch"), `a missing page answers ${missing.status}`);

if (live) {
  const packed = await get(base, { headers: { "accept-encoding": "br, gzip" } });
  expect(/br|gzip|zstd/.test(packed.headers.get("content-encoding") ?? ""), "pages are not compressed");
  const www = `www.${base.host}`;
  for (const [from, to] of [
    [`http://${base.host}/docs/privacy?a=1`, `https://${base.host}/docs/privacy?a=1`],
    [`https://${www}/docs/privacy?a=1`, `https://${base.host}/docs/privacy?a=1`],
    [`http://${www}/docs/privacy?a=1`, null],
  ]) {
    const res = await get(from).catch((e) => ({ status: String(e.cause?.code ?? e), headers: new Headers() }));
    const at = res.headers.get("location");
    expect([301, 308].includes(res.status) && (to ? at === to : at?.startsWith("https://")), `${from}: ${res.status} to ${at}`);
  }
}

// GitHub commit links are made from GitHub's own list; one of them is enough.
const others = [...outside].filter((url, i, all) => !url.includes("/commit/") || i === all.findIndex((u) => u.includes("/commit/")));
for (const url of others) {
  const res = await get(url, { redirect: "follow" }).catch(() => null);
  if (!res?.ok) console.log(`Look at this link yourself: ${url} (${res?.status ?? "no answer"})`);
}

for (const error of errors) console.error(error);
console.log(`${pages.size} pages, ${queue.length} addresses, ${anchors.length} places in pages, ${others.length} outside links: ${errors.length ? `${errors.length} wrong` : "all right"}.`);
process.exitCode = errors.length ? 1 : 0;
