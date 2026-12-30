// Run with: node --test downloads/downloads.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { register } from "node:module";
register(`data:text/javascript,${encodeURIComponent('export const load = (u, c, n) => u.endsWith("release.json") ? n(u, { ...c, importAttributes: { type: "json" } }) : n(u, c)')}`);
const { answer } = await import("./index.js");

const HASH = "a".repeat(64);
const OBJECT = `updates/objects/${HASH}`;
const SETUP = "Koala-Client-Setup-1.exe";
const list = { setup: SETUP, files: { [SETUP]: { tag: "v1", size: 10, sha256: "b".repeat(64) }, [OBJECT]: { tag: "v1", size: 5, sha256: HASH } } };
const asked = [];
const github = (status = 200) => async (url, { headers }) => {
  asked.push([url, headers.Range]);
  if (status !== 200) return new Response("GitHub's own page", { status });
  return headers.Range ? new Response("lo", { status: 206, headers: { "Content-Range": "bytes 3-4/5", "Content-Length": "2" } }) : new Response("hello", { headers: { "Content-Length": "5", "Set-Cookie": "x" } });
};
const none = async () => new Response(null, { status: 404 });
const ask = (path, more = {}, get = github(), assets = none) => answer(new Request(`https://downloads.koalaclient.net${path}`, more), list, get, assets);

test("gives out only what is listed, whole or in part", async () => {
  const whole = await ask(`/${OBJECT}`);
  assert.deepEqual([whole.status, await whole.text(), whole.headers.get("Set-Cookie"), whole.headers.get("ETag")], [200, "hello", null, `"${HASH}"`]);
  assert.match(whole.headers.get("Cache-Control"), /immutable/);
  const part = await ask(`/${OBJECT}`, { headers: { Range: "bytes=3-" } });
  assert.deepEqual([part.status, await part.text(), part.headers.get("Content-Range")], [206, "lo", "bytes 3-4/5"]);
  assert.deepEqual(asked, [[`https://github.com/William-Papps/koala-client/releases/download/v1/${HASH}`, undefined], [`https://github.com/William-Papps/koala-client/releases/download/v1/${HASH}`, "bytes=3-"]]);
  for (const path of ["/updates/objects/" + "c".repeat(64), "/release.json", "/index.js", "/constructor", "/..%2f..%2fx", "/v1/" + HASH]) assert.equal((await ask(path)).status, 404, path);
});

test("the setup is a download, and has an address that stays", async () => {
  assert.match((await ask(`/${SETUP}`)).headers.get("Content-Disposition"), /attachment; filename="Koala-Client-Setup-1.exe"/);
  assert.deepEqual([(await ask("/latest")).headers.get("Location"), (await ask("/")).headers.get("Location")], [`/${SETUP}`, "https://koalaclient.net/download"]);
  const head = await ask(`/${SETUP}`, { method: "HEAD" });
  assert.deepEqual([head.status, head.headers.get("Content-Length")], [200, "10"]);
  assert.equal((await ask(`/${SETUP}`, { method: "POST" })).status, 405);
  assert.equal((await ask(`/${SETUP}`, { headers: { "If-None-Match": `"${"b".repeat(64)}"` } })).status, 304);
});

test("GitHub's trouble is never handed on as a file, and never kept", async () => {
  for (const status of [404, 429, 500]) {
    const said = await ask(`/${OBJECT}`, {}, github(status));
    assert.deepEqual([said.status, said.headers.get("Cache-Control")], [503, "no-store"]);
  }
  assert.equal((await ask(`/${OBJECT}`, { headers: { Range: "bytes=9-" } }, github(416))).status, 416);
});

test("the list is asked for each time", async () => {
  const there = async () => new Response("{}", { headers: { "Cache-Control": "public, max-age=3600" } });
  assert.equal((await ask("/updates/latest.json", {}, github(), there)).headers.get("Cache-Control"), "no-cache");
  assert.equal((await ask("/updates/latest.json.sig", {}, github(), none)).status, 404);
});
