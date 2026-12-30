// Run with: node downloads/check.mjs [--online [address]]
//
// Whether what is about to go online belongs together: the signed list, its signature, and a file for
// everything it names. With --online, that each file arrives whole from the address players use.
import { createHash, createPublicKey, verify } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The public half of the updates' key, as every launcher has it. */
const KEY = "b4PSLbaSLOBvIAX5CBeU80SawGO+7hk7Fzv5ALxdL5U=";
const DOMAIN = "koala client update list 1\n";
const here = import.meta.dirname;
const release = JSON.parse(readFileSync(join(here, "release.json"), "utf8"));
const wrong = [];
const list = join(here, "files/updates/latest.json");

if (!release.version) {
  if (existsSync(list)) wrong.push("release.json has no version, but there is a list");
} else {
  const bytes = readFileSync(list);
  const signature = Buffer.from(readFileSync(`${list}.sig`, "utf8").trim(), "base64");
  const key = createPublicKey({ key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), Buffer.from(KEY, "base64")]), format: "der", type: "spki" });
  if (!verify(null, Buffer.concat([Buffer.from(DOMAIN), bytes]), key, signature)) wrong.push("latest.json isn't signed with the key that launchers have");
  const said = JSON.parse(bytes);
  if (said.version !== release.version) wrong.push(`latest.json is ${said.version}, release.json ${release.version}`);
  for (const { path, whole, patches = [] } of said.files) {
    for (const { sha256, size } of [whole, ...patches.map((p) => p.object)]) {
      const file = release.files[`updates/objects/${sha256}`];
      if (!file) wrong.push(`${path}: updates/objects/${sha256} is missing in release.json`);
      else if (file.sha256 !== sha256 || file.size !== size) wrong.push(`${path}: release.json says something else of ${sha256}`);
    }
  }
  if (!release.files[release.setup]) wrong.push("the setup isn't among the files");
}
for (const [name, f] of Object.entries(release.files)) {
  if (!/^(updates\/objects\/[0-9a-f]{64}|Koala-Client-Setup-[0-9a-z.-]+\.exe)$/.test(name)) wrong.push(`${name}: no such kind of file`);
  if (!/^[0-9a-f]{64}$/.test(f.sha256) || !Number.isSafeInteger(f.size) || !/^v[0-9a-z.-]+$/.test(f.tag)) wrong.push(`${name}: sha256, size and tag are needed`);
}

const at = process.argv.indexOf("--online");
if (at > 0 && !wrong.length) {
  const base = process.argv[at + 1] ?? "https://downloads.koalaclient.net";
  for (const [name, f] of Object.entries(release.files)) {
    const got = await fetch(`${base}/${name}`);
    const hash = createHash("sha256");
    let size = 0;
    if (got.ok) for await (const part of got.body) (hash.update(part), (size += part.length));
    if (!got.ok || size !== f.size || hash.digest("hex") !== f.sha256) wrong.push(`${name}: ${got.status}, ${size} of ${f.size} bytes, or damaged`);
    else console.log(`${name}: whole`);
  }
  if (release.version) {
    for (const name of ["latest.json", "latest.json.sig"]) {
      const got = Buffer.from(await (await fetch(`${base}/updates/${name}`)).arrayBuffer());
      if (!got.equals(readFileSync(join(here, "files/updates", name)))) wrong.push(`${name}: online is another one`);
    }
  }
}
if (wrong.length) {
  console.error(wrong.join("\n"));
  process.exit(1);
}
console.log(release.version ? `${release.version}: ${Object.keys(release.files).length} files, all right` : "nothing released yet");
