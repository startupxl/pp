// Starts the real server on a throwaway data store, with sign-in tokens for made-up accounts.
// With TEST_MYSQL=1 (plus DB_*), it uses that scratch MySQL database instead of a JSON file.
import { spawn } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { SignJWT, exportJWK, generateKeyPair } from "jose";

const here = path.dirname(fileURLToPath(import.meta.url));

export async function startServer(extraEnv = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pp-http-"));
  const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
  const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256", use: "sig" };
  const base = `http://127.0.0.1:${6200 + Math.floor(Math.random() * 1500)}`;
  const paypalLog = path.join(tmp, "paypal.log");
  fs.writeFileSync(paypalLog, "");
  const env = {
    ...process.env,
    PORT: new URL(base).port,
    CLIENT_DIST: path.join(tmp, "none"),
    JSON_DB_FILE: path.join(tmp, "db.json"),
    TEST_JWKS: JSON.stringify({ keys: [jwk] }),
    TEST_PAYPAL_LOG: paypalLog,
    PAYPAL_CLIENT_ID: "id",
    PAYPAL_CLIENT_SECRET: "test-only",
    PAYPAL_WEBHOOK_ID: "wh",
    PAYPAL_ENV: "sandbox",
    ...extraEnv,
  };
  if (process.env.TEST_MYSQL !== "1") Object.assign(env, { DB_HOST: "", DB_USER: "", DB_NAME: "" });
  const child = spawn(process.execPath, ["--import", pathToFileURL(path.join(here, "fakeProviders.mjs")).href, "server/index.js"], {
    cwd: path.join(here, "..", "..", ".."),
    env,
    stdio: "ignore",
  });
  for (let i = 0; ; i++) {
    if ((await fetch(`${base}/api/health`).catch(() => null))?.ok) break;
    if (i > 80) throw new Error("server never answered");
    await new Promise((r) => setTimeout(r, 150));
  }

  const token = (uid, { signedInSecondsAgo = 5, ...claims } = {}) => {
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT({ email: `${uid}@example.com`, name: uid, auth_time: now - signedInSecondsAgo, ...claims })
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setSubject(uid)
      .setIssuer("https://securetoken.google.com/principlepitch")
      .setAudience(claims.aud || "principlepitch")
      .setIssuedAt(now - 10)
      .setExpirationTime(now + 3000)
      .sign(privateKey);
  };

  /** Sends a request as `uid` (null = signed out). Returns { status, body }. */
  const as = async (uid, method, url, body, opts = {}) => {
    const headers = { "Content-Type": "application/json", ...opts.headers };
    if (uid) headers.Authorization = `Bearer ${await token(uid, opts.token)}`;
    const res = await fetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await res.text();
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, body: parsed, text, headers: res.headers };
  };

  return {
    as,
    token,
    env,
    paypalCalls: () => fs.readFileSync(paypalLog, "utf8").split("\n").filter(Boolean),
    stop: () => { child.kill(); fs.rmSync(tmp, { recursive: true, force: true }); },
  };
}
