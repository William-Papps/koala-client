// Run with: node cdn/check.mjs. Stops anything that doesn't belong in a public folder.
import { readdirSync, statSync } from "node:fs";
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
  if (!TYPES.includes(extname(path))) wrong.push(`${path}: only ${TYPES.join(" ")}`);
  if (!/^[a-z0-9][a-z0-9._/-]*$/.test(path)) wrong.push(`${path}: small letters, digits, - and . only`);
  if (info.size > LIMIT) wrong.push(`${path}: over 25 MB`);
}
if (wrong.length) {
  console.error(wrong.join("\n"));
  process.exit(1);
}
console.log(`${count} files, all right`);
