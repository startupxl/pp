import { test, expect } from "vitest";
import { isComplete, statement, CHOICES } from "./model";
import { full } from "../../fixtures/strategic_cascade";

test("each choice is complete by its own kind of answer", () => {
  const byKey = Object.fromEntries(CHOICES.map((c) => [c.key, isComplete(c, full.steps[c.key])]));
  expect(byKey).toEqual({ aspiration: true, whereToPlay: true, howToWin: true, capabilities: false, managementSystems: true });
});

test("a where-to-play list with tags is complete even without a stored type", () => {
  expect(isComplete(CHOICES[1], { tags: ["A"] })).toBe(true);
  expect(isComplete(CHOICES[1], {})).toBe(false);
});

test("the strategy statement needs the first three choices", () => {
  expect(statement(full.steps)).toBe(
    "We aim to become the app nurses use to pass English exams, with 50,000 paying learners by 2028, by playing in Nurses moving to the UK, Philippines and India and Hospital recruiters, and winning through practice built from real OET exam scenarios, marked by former examiners."
  );
  expect(statement({ aspiration: { value: "x" } })).toBe(null);
});
