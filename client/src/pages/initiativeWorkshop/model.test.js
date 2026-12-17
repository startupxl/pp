import { test, expect } from "vitest";
import { analyzeInitiative } from "./model";
import { full } from "../../fixtures/initiative_workshop";

test("keeps the page's clarity score and one-sentence pitch", () => {
  const a = analyzeInitiative(full);
  expect(a.filled).toBe(3);
  expect(a.clarity).toBe(75); // 55 complete + 20 evidence (40, 18%, 5, ...)
  expect(a.biasStatus).toBe("Neutral");
  expect(a.pitch).toBe(
    "We are building A click-and-collect counter in our 40 largest stores, live by March. This is vital because 18% of online orders are abandoned at the delivery fee step. To achieve this, our immediate strategy focuses on pilot in 5 stores in january, measure pickup time, then roll out in two waves."
  );
});

test("flags jargon and absolute claims", () => {
  const a = analyzeInitiative({ what: "Leverage synergy", why: "It will always work", how: "" });
  expect(a.jargon).toEqual(["synergy", "leverage"]);
  expect(a.biasStatus).toBe("Flagged");
  expect(a.pitch).toBe("");
});

test("an empty or old document has no content and no crash", () => {
  expect(analyzeInitiative({}).hasContent).toBe(false);
});
