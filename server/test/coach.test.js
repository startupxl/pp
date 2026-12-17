// Run: npm test. The coach prompt builder and the parser for its suggestions.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCoachMessages, parseCoachReply } from "../coach.js";

const framework = { name: "Issue Tree", category: "Problem Solving", description: "Split a problem into parts." };
const guide = { whatItIs: "A tree", whenToUse: "Big problems", howTo: "Branch out" };

test("parseCoachReply reads fenced JSON", () => {
  const text = 'Here you go\n```json\n{"reply":"Two gaps.","suggestions":[{"id":"s1","title":"Add seasonality","body":"Sign-ups dip every summer.","action":{"type":"add_branch","payload":{"text":"Seasonality"}}},{"id":"s2","title":"Split tracking","body":"Separate GA4 from CRM."}]}\n```';
  const out = parseCoachReply(text);
  assert.equal(out.reply, "Two gaps.");
  assert.equal(out.suggestions.length, 2);
  assert.equal(out.suggestions[0].action.type, "add_branch");
});

test("parseCoachReply falls back to plain text", () => {
  assert.deepEqual(parseCoachReply("Consider seasonality."), { reply: "Consider seasonality.", suggestions: [] });
});

test("parseCoachReply drops suggestions without a title or body", () => {
  const out = parseCoachReply('{"reply":"ok","suggestions":[{"id":"a","title":"T"},{"id":"b","title":"T","body":"B"},null]}');
  assert.deepEqual(out.suggestions.map((s) => s.id), ["b"]);
});

test("parseCoachReply gives suggestions without an id a stable one", () => {
  const out = parseCoachReply('{"reply":"ok","suggestions":[{"title":"T","body":"B"}]}');
  assert.equal(out.suggestions[0].id, "s1");
});

test("buildCoachMessages in check mode includes the document JSON and the allowed action types", () => {
  const msgs = buildCoachMessages({ framework, guide, title: "Why are sign-ups down?", data: { nodes: [{ id: "root", text: "Why?" }] }, mode: "check", allowedActions: ["add_branch"] });
  const system = msgs[0].content;
  assert.equal(msgs[0].role, "system");
  assert.match(system, /"nodes"/);
  assert.match(system, /add_branch/);
  assert.match(system, /"suggestions"/);
  assert.equal(msgs.at(-1).role, "user");
});

test("buildCoachMessages truncates data over 12000 characters", () => {
  const big = { text: "x".repeat(20000) };
  const system = buildCoachMessages({ framework, guide, data: big, mode: "check" })[0].content;
  assert.ok(system.length < 16000);
  assert.match(system, /truncated/);
});

test("chat mode without data keeps today's shape: system prompt, history, then the user's message", () => {
  const msgs = buildCoachMessages({ framework, guide, message: "  How do I start?  ", history: [{ role: "assistant", content: "Hi" }, { role: "tool", content: "x" }] });
  assert.equal(msgs[0].role, "system");
  assert.match(msgs[0].content, /Issue Tree/);
  assert.doesNotMatch(msgs[0].content, /"suggestions"/);
  assert.deepEqual(msgs.slice(1), [{ role: "assistant", content: "Hi" }, { role: "user", content: "How do I start?" }]);
});

test("check mode tells the coach each action's payload shape", () => {
  const msgs = buildCoachMessages({
    framework, guide, data: {}, mode: "check",
    allowedActions: [{ type: "set_note", payload: '{"force": one of ["rivalry","buyers"], "text": "the note"}' }, "add_branch"],
  });
  const system = msgs[0].content;
  assert.match(system, /"set_note" with payload \{"force": one of \["rivalry","buyers"\], "text": "the note"\}/);
  assert.match(system, /"add_branch"/);
});
