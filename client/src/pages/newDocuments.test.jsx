import { screen, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { TOOL_CONFIG } from "../startTool";
import IceScoring from "./IceScoring";
import MoscowPrioritization from "./MoscowPrioritization";
import SalesPipeline from "./SalesPipeline";
import LeadManagement from "./LeadManagement";
import ContentCalendar from "./ContentCalendar";
import SocialMediaStrategy from "./SocialMediaStrategy";
import ProductAnalytics from "./ProductAnalytics";
import OfferFit from "./OfferFit";
import MarketGap from "./MarketGap";

test.each([
  ["ice_scoring", IceScoring, "Add your first idea below."],
  ["moscow_prioritization", MoscowPrioritization, "Add items with hours to see how much of the work is must-have."],
  ["sales_pipeline", SalesPipeline, "Add your first deal below."],
  ["lead_management", LeadManagement, "No leads yet."],
  ["content_calendar", ContentCalendar, "Nothing planned yet."],
  ["social_media_strategy", SocialMediaStrategy, "Add the first place you'll post."],
  ["product_analytics", ProductAnalytics, "Add your first cohort."],
  ["offer_fit", OfferFit, "Add the first thing your customer needs."],
  ["market_gap", MarketGap, "Add the first thing buyers choose on."],
])("a new %s document opens empty, says what to add and saves nothing", async (type, Page, hint) => {
  const { route, buildData } = TOOL_CONFIG[type];
  renderFrameworkPage(Page, { route, type, fixture: buildData() });
  await frameReady();
  expect(screen.getByText(hint, { exact: false })).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|\[object/);
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expectNoSaveOnOpen();
});
