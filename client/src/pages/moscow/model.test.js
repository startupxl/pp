import { test, expect } from "vitest";
import { analyzeMoscow, defaultData, PRESSURE_TEXT } from "./model";

test("the defaults have 255 hours with must haves overloaded", () => {
  const a = analyzeMoscow(defaultData());
  expect(a.totalHours).toBe(255);
  expect(a.mustPct).toBeCloseTo(64.7, 1);
  expect(a.pressure).toBe("overloaded");
  expect(a.byColumn.must.hours).toBe(165);
  expect(a.byColumn.should.items.map((t) => t.index)).toEqual([2]);
  expect(PRESSURE_TEXT.overloaded("65%")).toBe("Must haves take 65% of the hours. Move some down or cut scope.");
});

test("20% or less is light, in between is balanced, no hours is balanced", () => {
  const at = (must, could) => analyzeMoscow({ tasks: [{ column: "must", hours: must }, { column: "could", hours: could }] }).pressure;
  expect(at(20, 80)).toBe("light");
  expect(at(40, 60)).toBe("balanced");
  expect(at(60, 40)).toBe("overloaded");
  expect(at(0, 0)).toBe("balanced");
});

test("blank hours count as 0 and an unknown priority is kept in other", () => {
  const a = analyzeMoscow({ tasks: [{ column: "must", hours: "" }, { column: "later", title: "X", hours: 10 }, { title: "No column", hours: 5 }] });
  expect(a.byColumn.must.hours).toBe(0);
  expect(a.other.map((t) => t.index)).toEqual([1, 2]);
  expect(a.totalHours).toBe(15);
});

test("missing tasks don't throw", () => {
  expect(analyzeMoscow({}).totalHours).toBe(0);
  expect(analyzeMoscow({ tasks: null }).other).toEqual([]);
});
