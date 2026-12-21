// Run: npm test. Per-account request limits, and what the AI is sent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { overLimit } from "../limits.js";
import { buildCoachMessages } from "../coach.js";

test("an account is stopped after its limit for the minute, without affecting anyone else", () => {
  const now = 1_000_000;
  for (let i = 0; i < 3; i++) assert.equal(overLimit("a", 3, now), false);
  assert.equal(overLimit("a", 3, now), true);
  assert.equal(overLimit("b", 3, now), false);
  assert.equal(overLimit("a", 3, now + 60_000), false);
});

test("the coach is sent at most 4,000 characters of a message and of each earlier turn", () => {
  const long = "x".repeat(50_000);
  const messages = buildCoachMessages({ framework: { name: "A", category: "B", description: "C" }, message: long, history: [{ role: "user", content: long }] });
  assert.deepEqual(messages.slice(1).map((m) => m.content.length), [4000, 4000]);
});
