// Run: npm test. Listing documents: by type, and all of a user's documents (for My work).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import os from "os";
import path from "path";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pp-docs-"));
process.env.JSON_DB_FILE = path.join(tmp, "db.json");
for (const k of ["DB_HOST", "DB_USER", "DB_NAME"]) delete process.env[k];
const store = await import("../store.js");

const wait = () => new Promise((r) => setTimeout(r, 5));

test("listDocuments without a type returns all of the user's documents, newest first, and nobody else's", async () => {
  await store.createDocument({ userId: "u1", type: "okr", title: "A", data: {} });
  await wait();
  await store.createDocument({ userId: "u1", type: "burn_rate", title: "B", data: {} });
  await store.createDocument({ userId: "u2", type: "okr", title: "C", data: {} });
  const all = await store.listDocuments(null, "u1");
  assert.equal(all.length, 2);
  assert.ok(all.every((d) => d.userId === "u1"));
  assert.deepEqual(all.map((d) => d.title), ["B", "A"]);
});

test("listDocuments with a type still filters by type", async () => {
  const okrs = await store.listDocuments("okr", "u1");
  assert.deepEqual(okrs.map((d) => d.title), ["A"]);
});
