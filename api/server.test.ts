// Run with: node --test api/server.test.ts
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { makeServer } from "./server.ts";

const server = makeServer();
let base = "";
before(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

const post = (path: string, body: string) => fetch(base + path, { method: "POST", body });

test("it answers each part of the service", async () => {
  assert.match((await (await post("/v1/auth/start", "")).json()).server_id, /^c0a1ac0de[0-9a-f]{31}$/);
  assert.equal((await post("/v1/auth/finish", "{}")).status, 400);
  assert.equal((await post("/v1/presence", '{"listed":true}')).status, 401);
  assert.deepEqual((await (await post("/v1/worn", `{"players":["${"a".repeat(32)}"]}`)).json()).horizon, []);
});

test("it refuses everything else", async () => {
  assert.equal((await fetch(base + "/")).status, 404);
  assert.equal((await fetch(base + "/v1/worn")).status, 405);
  assert.equal((await post("/v1/../healthz/x", "")).status, 404);
  assert.equal((await post("/v1/worn", "x".repeat(5000))).status, 400);
  assert.equal((await post("/v1/worn", "x".repeat(20_000)).catch(() => ({ status: 413 }))).status, 413);
  assert.equal((await fetch(base + "/healthz")).status, 200);
});
