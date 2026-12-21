import { test, expect } from "vitest";
import { hasNaN } from "../../test/pageKit";
import { analyzeOfferFit, defaultData, withDefaults } from "./model";

const N = (need, matters, answer = "", proof = "none") => ({ need, matters, answer, proof });

test("counts answers among the needs rated 4 or 5", () => {
  const a = analyzeOfferFit({ needs: [N("A", 5, "yes"), N("B", 4), N("C", 5, "yes", "paid"), N("D", 2, "yes")] });
  expect(a).toMatchObject({ usesTop: true, answered: 2, total: 3, answers: 3, proven: 1 });
  expect(a.gap).toMatchObject({ need: "B", index: 1 });
});

test("with nothing rated 4 or 5 it counts every need", () => {
  expect(analyzeOfferFit({ needs: [N("A", 3, "yes"), N("B", "")] })).toMatchObject({ usesTop: false, answered: 1, total: 2, rated: 1 });
});

test("the biggest gap is the highest rated, first in the list on a tie", () => {
  expect(analyzeOfferFit({ needs: [N("A", 3), N("B", 5), N("C", 5)] }).gap.need).toBe("B");
  expect(analyzeOfferFit({ needs: [N("A", 3, "yes")] })).toMatchObject({ gap: null, unanswered: 0 });
  expect(analyzeOfferFit({ needs: [N("A", ""), N("B", 1)] }).gap.need).toBe("B");
  expect(analyzeOfferFit({ needs: [N("A", ""), N("B", "")] })).toMatchObject({ gap: null, unanswered: 2 });
});

test("being told isn't proof, and proof without an answer doesn't count", () => {
  expect(analyzeOfferFit({ needs: [N("A", 5, "yes", "said"), N("B", 5, "", "paid"), N("C", 5, "yes", "tried")] })).toMatchObject({ answers: 2, proven: 1 });
});

test("a row keeps its stored position when a blank row before it is left out", () => {
  expect(analyzeOfferFit({ needs: [N(" ", 5), N("B", 5)] })).toMatchObject({ total: 1, gap: { need: "B", index: 1 } });
});

test("odd stored values don't break it", () => {
  for (const d of [undefined, null, {}, { needs: null }, { needs: "x" }, { needs: [null, N("A", "9", 5, "maybe"), N("  ", 5)] }, { extras: "one note" }]) {
    expect(hasNaN(analyzeOfferFit(d))).toBe(false);
  }
  expect(analyzeOfferFit({ needs: [N("A", "9")] }).needs[0].matters).toBe(5);
  expect(analyzeOfferFit({ needs: [N("A", "high")] }).needs[0].matters).toBeNull();
  expect(analyzeOfferFit({ extras: "one note" }).extras).toEqual(["one note"]);
});

test("the defaults hold no sample rows", () => {
  expect(defaultData()).toEqual({ customer: "", needs: [], extras: [] });
  expect(withDefaults({ customer: "Cafés", old: 1 })).toEqual({ customer: "Cafés", old: 1, needs: [], extras: [] });
});
