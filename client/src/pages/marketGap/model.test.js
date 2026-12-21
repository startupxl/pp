import { test, expect } from "vitest";
import { hasNaN } from "../../test/pageKit";
import { analyzeMarketGap, defaultData, moveFor, movesFor, planFor, removeRival, score, withDefaults } from "./model";

test.each([[5, 0, "drop"], [6, 3, "cut"], [5, "", "keep"], [5, 5, "keep"], [5, 8, "raise"], [0, 7, "add"], [0, 0, "keep"], ["", 5, null]])(
  "today %s, plan %s is %s",
  (you, plan, move) => expect(moveFor(you, plan)).toBe(move)
);

test.each([[0, ["keep", "add"]], [1, ["drop", "keep", "raise"]], [5, ["drop", "cut", "keep", "raise"]], [10, ["drop", "cut", "keep"]], ["", []]])(
  "moves possible from %s",
  (you, moves) => expect(movesFor(you)).toEqual(moves)
);

test("every move offered gives a plan that reads back as that move", () => {
  for (let you = 0; you <= 10; you++) for (const m of movesFor(you)) expect(moveFor(you, planFor(m, you)), `${m} from ${you}`).toBe(m);
});

test("a score is a whole number from 0 to 10, or null when there isn't one", () => {
  expect([score(14), score(-2), score("7"), score(4.6), score(0)]).toEqual([10, 0, 7, 5, 0]);
  expect([score(""), score(null), score(undefined), score("25k")]).toEqual([null, null, null, null]);
});

test("stands apart needs 3 points from every scored rival", () => {
  const a = analyzeMarketGap({
    rivals: ["A", "B"],
    factors: [
      { name: "Price", you: 5, plan: 8, rivals: [5, 5] },
      { name: "Speed", you: 5, plan: 7, rivals: [5, 5] },
      { name: "Range", you: 6, plan: 0, rivals: [6, ""] },
      { name: "Hours", you: 9, plan: "", rivals: [6, 7] },
    ],
  });
  expect(a).toMatchObject({ scored: 4, unscored: 0, apartToday: 0, apartPlan: 2, more: ["Price", "Speed"], less: ["Range"], warning: null });
});

test("a factor without your score or any rival's isn't counted", () => {
  const a = analyzeMarketGap({ rivals: ["A"], factors: [{ name: "X", you: "", rivals: [3] }, { name: "Y", you: 9, rivals: [""] }] });
  expect(a).toMatchObject({ scored: 0, unscored: 2, apartPlan: 0 });
});

test("a score left behind by a rival that isn't listed doesn't count", () => {
  expect(analyzeMarketGap({ rivals: [], factors: [{ name: "X", you: 9, rivals: [3] }] })).toMatchObject({ scored: 0, factors: [{ rivals: [] }] });
});

test("warns when nothing pays for the additions, and when nothing is added", () => {
  const f = (you, plan) => ({ name: "n", you, plan, rivals: [5] });
  const warning = (...factors) => analyzeMarketGap({ rivals: ["A"], factors }).warning;
  expect(warning(f(5, 9))).toBe("only-adding");
  expect(warning(f(5, 0))).toBe("only-cutting");
  expect(warning(f(5, ""))).toBeNull();
  expect(warning(f(5, 9), f(5, 0))).toBeNull();
});

test("removing a rival takes its scores from every factor and leaves the rest", () => {
  expect(removeRival({ note: "kept", rivals: ["A", "B", "C"], factors: [{ name: "X", rivals: [1, 2, 3] }, { name: "Y" }] }, 1)).toEqual({
    note: "kept",
    rivals: ["A", "C"],
    factors: [{ name: "X", rivals: [1, 3] }, { name: "Y", rivals: [] }],
  });
});

test("odd stored values don't break it", () => {
  for (const d of [undefined, null, {}, { rivals: null, factors: "x" }, { rivals: ["A"], factors: [null, { name: 5, you: "25k", plan: 99, rivals: null }] }]) {
    expect(hasNaN(analyzeMarketGap(d))).toBe(false);
  }
});

test("the defaults hold no sample rows", () => {
  expect(defaultData()).toEqual({ rivals: [], factors: [] });
  expect(withDefaults({ old: 1 })).toEqual({ old: 1, rivals: [], factors: [] });
});
