import { test, expect } from "vitest";
import { quadrantFor, group, sampleStakeholders } from "./model";
import { full } from "../../fixtures/stakeholder_mapping";

test("quadrantFor splits power and interest at 50", () => {
  expect(quadrantFor(85, 30)).toBe("satisfy");
  expect(quadrantFor(65, 80)).toBe("manage");
  expect(quadrantFor(25, 20)).toBe("monitor");
  expect(quadrantFor(30, 70)).toBe("inform");
  expect(quadrantFor(50, 50)).toBe("manage");
});

test("group keeps each stakeholder's position in the stored list", () => {
  const g = group(full.stakeholders);
  expect(g.manage.map((s) => s.index)).toEqual([0, 3]);
  expect(g.satisfy.map((s) => s.index)).toEqual([1]);
  expect(g.inform.map((s) => s.index)).toEqual([2]);
  expect(g.monitor.map((s) => s.index)).toEqual([4]);
});

test("the samples match the page's existing ones", () => {
  expect(sampleStakeholders().map((s) => s.name)).toEqual(["CEO Office", "Tech Lead", "Lead Investor", "Suppliers", "Community"]);
});
