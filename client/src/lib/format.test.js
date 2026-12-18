import { test, expect } from "vitest";
import { money, pct } from "./format";

test("money groups thousands and puts the sign first", () => {
  expect(money(24500)).toBe("$24,500");
  expect(money(-1200)).toBe("-$1,200");
  expect(money(1999.6)).toBe("$2,000");
  expect(money("x")).toBe("$0");
});

test("pct rounds and shows a dash for non-numbers", () => {
  expect(pct(52.33)).toBe("52%");
  expect(pct(0.968, 1)).toBe("1.0%");
  expect(pct(Infinity)).toBe("—");
  expect(pct(undefined)).toBe("—");
});
