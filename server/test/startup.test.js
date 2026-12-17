// Run: npm test. If the database can't be reached at startup, the server still starts and
// /api/health says why (an error code only, never credentials), instead of exiting and
// leaving the host to show a bare 503.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

test("a database that can't be reached leaves the server up, and health reports the error code", async () => {
  const port = 5600 + Math.floor(Math.random() * 300);
  const child = spawn(process.execPath, ["server/index.js"], {
    cwd: root,
    env: { ...process.env, PORT: String(port), DB_HOST: "127.0.0.1", DB_PORT: "1", DB_USER: "nobody", DB_PASSWORD: "s3cret-not-shown", DB_NAME: "nothing" },
    stdio: "ignore",
  });
  try {
    let res;
    for (let i = 0; i < 40 && !res; i++) {
      await new Promise((r) => setTimeout(r, 150));
      res = await fetch(`http://127.0.0.1:${port}/api/health`).catch(() => null);
    }
    assert.ok(res, "server never answered: it exited on the database error");
    assert.equal(res.status, 503);
    const text = await res.text();
    const body = JSON.parse(text);
    assert.equal(body.ok, false);
    assert.equal(body.dataStore, "mysql");
    assert.equal(body.error, "ECONNREFUSED");
    assert.ok(!text.includes("s3cret-not-shown"));
    assert.ok(!text.includes("nobody"));
  } finally {
    child.kill();
  }
});
