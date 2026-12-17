// Copies everything in a JSON store file (server/data/db.json) into MySQL.
// Run it once, when moving the live app from the JSON file to MySQL.
//
//   DB_HOST=… DB_USER=… DB_PASSWORD=… DB_NAME=… node server/migrate-json-to-mysql.js path/to/db.json
//   … add --apply to write. Without it, it only reports what it would copy.
//
// IDs are kept, so links to workspaces (/issue-tree/12 and so on) still work.
// Rows whose ID already exists in MySQL are left alone, so it's safe to run twice.
import fs from "fs";

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const file = args.find((a) => !a.startsWith("--"));

if (!file || !fs.existsSync(file)) {
  console.error("Usage: node server/migrate-json-to-mysql.js path/to/db.json [--apply]");
  process.exit(1);
}
if (!(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME)) {
  console.error("Set DB_HOST, DB_USER, DB_PASSWORD and DB_NAME first.");
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(file, "utf-8"));
const mysqlStore = await import("./mysqlStore.js");
const { pool } = mysqlStore;

const toDate = (v) => (v ? new Date(v) : null);
const json = (v) => (v == null ? null : JSON.stringify(v));

// [label, rows, SQL, row -> params]
const plan = [
  ["sessions", data.sessions || [],
    "INSERT IGNORE INTO sessions (id, user_id, title, framework_id, context_text, stage, committed, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    (s) => [s.id, s.userId, s.title || "Untitled Session", s.frameworkId || 1, s.contextText || "", s.stage || "context", s.committed ? 1 : 0, toDate(s.createdAt), toDate(s.updatedAt)]],
  ["analyses", data.analyses || [],
    "INSERT IGNORE INTO analyses (id, session_id, quadrants, metrics, insights, executive_summary, generated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    (a) => [a.id, a.sessionId, json(a.quadrants), json(a.metrics), json(a.insights), a.executiveSummary || null, toDate(a.generatedAt)]],
  ["documents", data.documents || [],
    "INSERT IGNORE INTO tool_documents (id, user_id, type, title, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    (d) => [d.id, d.userId, d.type, d.title || "Untitled", json(d.data ?? {}), toDate(d.createdAt), toDate(d.updatedAt)]],
  ["subscriptions", data.subscriptions || [],
    "INSERT IGNORE INTO subscriptions (user_id, plan, status, seats, paypal_subscription_id, paypal_plan_id, current_period_end) VALUES (?, ?, ?, ?, ?, ?, ?)",
    (s) => [s.userId, s.plan || "free", s.status || "active", s.seats || 1, s.paypalSubscriptionId || null, s.paypalPlanId || null, toDate(s.currentPeriodEnd)]],
  ["aiUsage", data.aiUsage || [],
    "INSERT IGNORE INTO ai_usage (user_id, period, used, addon_balance) VALUES (?, ?, ?, ?)",
    (u) => [u.userId, u.period, u.used || 0, u.addonBalance || 0]],
  ["aiUsageLog", data.aiUsageLog || [],
    "INSERT IGNORE INTO ai_usage_log (id, user_id, feature, tool, tokens_in, tokens_out, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    (l) => [l.id, l.userId, l.feature, l.tool || null, l.tokensIn || null, l.tokensOut || null, toDate(l.createdAt)]],
  ["consents", data.consents || [],
    "INSERT IGNORE INTO consents (id, user_id, terms_version, method, accepted_at) VALUES (?, ?, ?, ?, ?)",
    (c) => [c.id, c.userId, c.termsVersion, c.method, toDate(c.acceptedAt)]],
];

console.log(`${apply ? "Copying" : "Dry run: would copy"} from ${file} to MySQL database ${process.env.DB_NAME}:`);
for (const [label, rows] of plan) console.log(`  ${label}: ${rows.length}`);
if (!apply) {
  console.log("Nothing written. Add --apply to copy.");
  await pool.end();
  process.exit(0);
}

await mysqlStore.init(); // creates the tables and loads the framework catalog
const conn = await pool.getConnection();
try {
  await conn.beginTransaction();
  for (const [label, rows, sql, params] of plan) {
    let added = 0;
    for (const row of rows) {
      const [r] = await conn.query(sql, params(row));
      added += r.affectedRows;
    }
    console.log(`  ${label}: ${added} added, ${rows.length - added} already there`);
  }
  await conn.commit();
  console.log("Done. Now set the DB_* variables on the live app and restart it.");
} catch (err) {
  await conn.rollback();
  console.error("Nothing was copied:", err.message);
  process.exitCode = 1;
} finally {
  conn.release();
  await pool.end();
}
