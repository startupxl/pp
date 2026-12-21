import { test, expect, vi } from "vitest";
import { cleanup } from "@testing-library/react";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan, resetPlanCache: () => {} }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));
import { renderFrameworkPage, frameReady } from "../test/pageKit";
import { FIXTURES } from "../fixtures";
import { PAGES, asText } from "../dev/Gallery";

// Old or imported documents can hold "25k" where a page expects 25.
const tools = Object.keys(PAGES).filter((t) => FIXTURES[t]?.full && !t.startsWith("swot"));

test("covers every framework page", () => expect(tools.length).toBeGreaterThan(70));

test.each(tools)("%s: numbers stored as text never show or draw NaN", async (tool) => {
  renderFrameworkPage(PAGES[tool], { route: "doc", type: tool, fixture: asText(FIXTURES[tool].full) });
  await frameReady();
  const work = document.querySelector("[data-work-area]").innerHTML;
  expect(work.match(/.{0,80}(\bNaN\b|Infinity).{0,40}/g)).toBeNull();
  cleanup();
});
