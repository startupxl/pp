import { screen, fireEvent, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/product_roadmap";
import ProductRoadmap from "./ProductRoadmap";

const open = (fixture) => renderFrameworkPage(ProductRoadmap, { route: "product-roadmap", type: "product_roadmap", fixture });

standardPageTests({
  Page: ProductRoadmap,
  route: "product-roadmap",
  type: "product_roadmap",
  full,
  edit: {
    name: "updating one milestone's progress",
    run: async (s) => fireEvent.change(s.getByRole("slider", { name: "Progress, Sync with practice management systems" }), { target: { value: "35" } }),
    paths: ["quarters.1.milestones.0.progress"],
    expect: (saved) => expect(saved.quarters[1].milestones[0].progress).toBe(35),
  },
});

test("leads with average progress and the weakest quarter", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Average progress" });
  expect(answer).toHaveTextContent("40%");
  expect(answer).toHaveTextContent(/Q3: Ecosystem is trailing at 0%/);
});

test("moving a milestone to the next quarter keeps all its fields", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Move Stop double bookings to Q2: Scaling" }));
  await new Promise((r) => setTimeout(r, 650));
  const { lastSavedData } = await import("../test/pageKit");
  const saved = lastSavedData();
  expect(saved.quarters[0].milestones.map((m) => m.id)).toEqual(["m1"]);
  expect(saved.quarters[1].milestones[1]).toEqual(full.quarters[0].milestones[1]);
});

test("the first quarter can't move anything earlier", async () => {
  open(full);
  await frameReady();
  const q1 = screen.getByRole("region", { name: "Q1: Foundation" });
  expect(within(q1).queryByRole("button", { name: /^Move Online booking for new patients to Q4/ })).toBeNull();
});

test("an empty document shows four quarters and saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("region", { name: "Q4: Intelligence" })).toBeInTheDocument();
  await expectNoSaveOnOpen();
});

test("moving a milestone keeps keyboard focus on one of its move buttons", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Move Stop double bookings to Q2: Scaling" }));
  expect(document.activeElement?.getAttribute("aria-label")).toMatch(/^Move Stop double bookings to /);
});
