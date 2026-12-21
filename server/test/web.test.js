// Run: npm test. What the running server sends: security headers, robots rules, real 404s,
// request limits. Uses a throwaway client build so it doesn't need `npm run build`.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pp-web-"));
const base = `http://127.0.0.1:${5900 + Math.floor(Math.random() * 300)}`;
let child;

before(async () => {
  const dist = path.join(tmp, "dist");
  fs.mkdirSync(path.join(dist, "assets"), { recursive: true });
  fs.writeFileSync(path.join(dist, "index.html"), "<!doctype html><title>app</title>");
  fs.writeFileSync(path.join(dist, "assets", "index-abc.js"), "1");
  child = spawn(process.execPath, ["server/index.js"], {
    cwd: root,
    env: { ...process.env, PORT: new URL(base).port, CLIENT_DIST: dist, JSON_DB_FILE: path.join(tmp, "db.json"), DB_HOST: "", DB_USER: "", DB_NAME: "" },
    stdio: "ignore",
  });
  for (let i = 0; i < 40; i++) {
    if (await fetch(`${base}/api/health`).catch(() => null)) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("server never answered");
});
after(() => {
  child.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("every response carries the security headers and doesn't name the server", async () => {
  for (const p of ["/", "/api/health", "/assets/index-abc.js", "/missing.js"]) {
    const { headers } = await fetch(base + p);
    const csp = headers.get("content-security-policy") || "";
    assert.match(csp, /default-src 'self'/, p);
    assert.match(csp, /frame-ancestors 'none'/, p);
    assert.match(csp, /object-src 'none'/, p);
    assert.doesNotMatch(csp.match(/script-src[^;]*/)[0], /unsafe|\*/, p);
    assert.equal(headers.get("x-content-type-options"), "nosniff", p);
    assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", p);
    assert.match(headers.get("strict-transport-security"), /max-age=31536000/, p);
    assert.equal(headers.get("cross-origin-opener-policy"), "same-origin-allow-popups", p); // Google sign-in opens a popup
    assert.equal(headers.get("x-powered-by"), null, p);
  }
});

test("other sites can't read the API from a browser", async () => {
  const res = await fetch(`${base}/api/health`, { headers: { Origin: "https://evil.example" } });
  assert.equal(res.headers.get("access-control-allow-origin"), null);
});

test("app pages ask not to be indexed; sign-in and sign-up may be", async () => {
  for (const p of ["/", "/library", "/burn-rate/3"]) {
    const res = await fetch(base + p);
    assert.equal(res.status, 200);
    assert.match(res.headers.get("x-robots-tag") || "", /noindex/, p);
  }
  for (const p of ["/signin", "/signup"]) assert.equal((await fetch(base + p)).headers.get("x-robots-tag"), null, p);
});

test("a missing file is a 404, not the app's page", async () => {
  for (const p of ["/llms.txt", "/assets/old-123.js", "/.env", "/.git/HEAD", "/backup.zip"]) assert.equal((await fetch(base + p)).status, 404, p);
  const api = await fetch(`${base}/api/nothing`);
  assert.equal(api.status, 404);
  assert.deepEqual(await api.json(), { error: "Not found" });
});

test("hashed files are cached for a year, the page itself never", async () => {
  assert.match((await fetch(`${base}/assets/index-abc.js`)).headers.get("cache-control"), /max-age=31536000, immutable/);
  for (const p of ["/", "/library"]) assert.equal((await fetch(base + p)).headers.get("cache-control"), "no-cache", p);
});

test("security.txt says how to report a problem and hasn't expired", async () => {
  const text = await (await fetch(`${base}/.well-known/security.txt`)).text();
  assert.match(text, /^Contact: mailto:hello@principlepitch\.com$/m);
  const expires = new Date(text.match(/^Expires: (.+)$/m)[1]);
  assert.ok(expires > new Date() && expires < Date.now() + 366 * 864e5);
});

test("a large document gets past the body limit; an oversized or broken body gets a plain 4xx", async () => {
  const send = (body) => fetch(`${base}/api/documents/1`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body });
  assert.equal((await send(JSON.stringify({ data: "x".repeat(400_000) }))).status, 401); // read in full, then asked to sign in
  const big = await send(JSON.stringify({ data: "x".repeat(1_200_000) }));
  assert.equal(big.status, 413);
  assert.match((await big.json()).error, /too large/);
  const broken = await send("{");
  assert.equal(broken.status, 400);
  assert.doesNotMatch(await broken.text(), /SyntaxError|JSON at|node_modules/);
});

test("robots.txt lets search engines see the noindex, and says no to AI training", () => {
  const robots = fs.readFileSync(path.join(root, "client/public/robots.txt"), "utf8");
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Content-Signal: search=yes, ai-input=yes, ai-train=no$/m);
  assert.match(robots, /^Disallow: \/api\/$/m);
  const [everyone] = robots.split(/\n\n/);
  assert.doesNotMatch(everyone, /^Disallow: \/$/m);
});
