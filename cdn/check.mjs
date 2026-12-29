// Run with: node cdn/check.mjs. Stops anything that doesn't belong in a public folder.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const root = join(import.meta.dirname, "files");
const TYPES = [".svg", ".png", ".webp", ".json", ".ogg", ".woff2"];
const LIMIT = 25 * 1024 * 1024;
const wrong = [];
let count = 0;
for (const name of readdirSync(root, { recursive: true })) {
  const path = name.replaceAll("\\", "/");
  const info = statSync(join(root, name));
  if (info.isDirectory() || path === "_headers" || path === "_redirects") continue;
  count++;
  // Released cosmetics, as `koala content` writes them: a signed list, and files named by their SHA-256.
  const object = /^content\/objects\/([0-9a-f]{64})$/.exec(path)?.[1];
  if (object) {
    if (createHash("sha256").update(readFileSync(join(root, name))).digest("hex") !== object) wrong.push(`${path}: its name isn't its SHA-256`);
  } else if (path !== "content/content.index" && !TYPES.includes(extname(path))) wrong.push(`${path}: only ${TYPES.join(" ")}`);
  if (!/^[a-z0-9][a-z0-9._/-]*$/.test(path)) wrong.push(`${path}: small letters, digits, - and . only`);
  if (info.size > LIMIT) wrong.push(`${path}: over 25 MB`);
}
if (wrong.length) {
  console.error(wrong.join("\n"));
  process.exit(1);
}
console.log(`${count} files, all right`);
