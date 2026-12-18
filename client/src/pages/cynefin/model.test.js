import { test, expect } from "vitest";
import { analyzeCynefin, groupByDomain } from "./model";

test("no situations means no dominant domain", () => {
  expect(analyzeCynefin({ situations: [] }).dominant).toBeNull();
});

test("a tie keeps the first domain in order", () => {
  const a = analyzeCynefin({ situations: [{ domain: "complex" }, { domain: "clear" }] });
  expect(a.dominant).toBe("clear");
  expect(a.counts).toEqual({ clear: 1, complicated: 0, complex: 1, chaotic: 0 });
});

test("groups by domain, keeping positions, with unknown domains apart", () => {
  const g = groupByDomain([{ domain: "chaotic" }, { domain: "disorder" }, { domain: "chaotic" }]);
  expect(g.chaotic.map((x) => x.index)).toEqual([0, 2]);
  expect(g.other.map((x) => x.index)).toEqual([1]);
  expect(g.clear).toEqual([]);
});
