// Run with: node downloads/make.mjs <version> <setup.exe> <folder of `koala updates make`>
//
// Writes what goes online for a release: the signed list into files/, and release.json, which the Worker
// and the website's download page read. It puts what has to be uploaded to the GitHub release into upload/.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const [version, setup, updates] = process.argv.slice(2);
if (!version || !setup || !updates) throw new Error("node downloads/make.mjs <version> <setup.exe> <updates folder>");
const here = import.meta.dirname;
const place = join(here, "release.json");
const before = JSON.parse(readFileSync(place, "utf8"));
const tag = `v${version}`;
const upload = join(here, "upload");
rmSync(upload, { recursive: true, force: true });
mkdirSync(upload);
const files = {};
const take = (name, path) => {
  const bytes = readFileSync(path);
  const file = { tag, size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  const old = before.files[name];
  // What an earlier release has under this name is the same file, and stays where it is.
  if (old && old.sha256 !== file.sha256) throw new Error(`${name} was released before with other content. A released file never changes: raise the version.`);
  files[name] = old ?? file;
  if (!old) copyFileSync(path, join(upload, basename(name)));
};
take(basename(setup), setup);
const list = JSON.parse(readFileSync(join(updates, "latest.json"), "utf8"));
if (list.version !== version) throw new Error(`the updates are ${list.version}, not ${version}`);
const objects = new Set(readdirSync(join(updates, "objects")));
for (const f of list.files) for (const { sha256 } of [f.whole, ...f.patches.map((p) => p.object)]) {
  if (!objects.has(sha256)) throw new Error(`objects/${sha256} is missing`);
  take(`updates/objects/${sha256}`, join(updates, "objects", sha256));
}
mkdirSync(join(here, "files/updates"), { recursive: true });
for (const name of ["latest.json", "latest.json.sig"]) copyFileSync(join(updates, name), join(here, "files/updates", name));
// Files of the releases before stay: somebody may be in the middle of downloading one.
writeFileSync(place, `${JSON.stringify({ version, tag, build: list.build, date: new Date().toISOString().slice(0, 10), setup: basename(setup), files: { ...before.files, ...files } }, null, 2)}\n`);
console.log(`${version}: upload these to the GitHub release ${tag}, then push:\n${readdirSync(upload).map((n) => `  ${join(upload, n)}`).join("\n")}`);
