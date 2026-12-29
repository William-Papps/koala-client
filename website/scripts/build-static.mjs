// Builds the public site into `out`, then refuses it if a file holds something that must not be public.
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { join, relative, sep } from "node:path";

rmSync("out", { recursive: true, force: true });
const env = { ...process.env, STATIC_SITE: "1", NEXT_TELEMETRY_DISABLED: "1" };
const built = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", env });
if (built.status !== 0) process.exit(built.status ?? 1);

const list = () => readdirSync("out", { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));

// On Windows, Next.js puts `__next.docs.__PAGE__.txt` (what a page loads before you click a link) in a
// folder `__next.docs`. The browser asks for the name with dots.
for (const file of list()) {
  const parts = relative("out", file).split(sep);
  const at = parts.findIndex((part) => part.startsWith("__next."));
  if (at >= 0 && at < parts.length - 1) renameSync(file, join("out", ...parts.slice(0, at), parts.slice(at).join(".")));
}
for (const f of readdirSync("out", { recursive: true, withFileTypes: true })) {
  if (f.isDirectory() && f.name.startsWith("__next.")) rmSync(join(f.parentPath, f.name), { recursive: true, force: true });
}

const FORBIDDEN = {
  "an address on this computer": /\b(?:localhost|127\.0\.0\.1):\d+/,
  "an address on a home network": /\b(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/,
  "a folder on someone's computer": /[A-Za-z]:(?:\\{1,2}|\/)(?:Users|a)(?:\\|\/)|\/(?:home|Users)\/[a-z]+\//,
  "a private key": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  "a GitHub token": /\bgh[a-z]_[A-Za-z0-9]{30,}|\bgithub_pat_\w{30,}/,
  "a Discord webhook": /discord(?:app)?\.com\/api\/webhooks\/\d/,
  "an email address": /\b[\w.+-]+@(?:gmail|outlook|hotmail|icloud|proton)\.\w+/i,
};
const files = list();
let bad = 0;
for (const file of files) {
  if (file.endsWith(".map")) {
    console.error(`${file}: a source map`);
    bad++;
  }
  if (!/\.(?:html|js|css|json|txt|svg|map)$|_headers$/.test(file)) continue;
  const text = readFileSync(file, "utf8");
  const secret = process.env.GITHUB_TOKEN;
  if (secret && text.includes(secret)) {
    console.error(`${file}: the build's GitHub token`);
    bad++;
  }
  for (const [what, pattern] of Object.entries(FORBIDDEN)) {
    const found = pattern.exec(text);
    if (!found) continue;
    console.error(`${file}: ${what} (at ${found.index})`);
    bad++;
  }
}
if (bad) process.exit(1);
console.log(`${files.length} files in out, none with anything private.`);
