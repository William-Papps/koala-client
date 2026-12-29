// Puts the store together in out/: its own files, and the brand's from the main site, so there is one copy of those.
// Run with: node store/build.mjs. It stops if the page asks for anything it doesn't have, or could take money.
import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const here = import.meta.dirname;
const brand = join(here, "../website/public");
const out = join(here, "out");
rmSync(out, { recursive: true, force: true });
cpSync(join(here, "site"), out, { recursive: true });
for (const file of ["logo.svg", "mark.svg", "mascot-asleep.svg", "fonts/Geist-Regular.ttf", "fonts/Geist-Medium.ttf", "fonts/Geist-SemiBold.ttf", "fonts/OFL-Geist.txt"]) {
  cpSync(join(brand, file), join(out, file));
}

const html = readFileSync(join(out, "index.html"), "utf8");
const css = readFileSync(join(out, "store.css"), "utf8");
const wrong = [];
for (const [, path] of [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g), ...css.matchAll(/url\((\/[^)]+)\)/g)]) {
  if (!existsSync(join(out, path))) wrong.push(`${path} is missing`);
}
if (/<(form|input|script|iframe)\b/i.test(html)) wrong.push("the coming-soon page has no forms, scripts or frames");
if (!html.includes("NOT AN OFFICIAL MINECRAFT PRODUCT")) wrong.push("the notice that this isn't Mojang's is gone");
if (/localhost|127\.0\.0\.1|192\.168\./.test(html + css)) wrong.push("it names a private address");
if (wrong.length) {
  console.error(wrong.join("\n"));
  process.exit(1);
}
console.log("store: built and checked");
