import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/pricing_packaging";
import PricingPackaging from "./PricingPackaging";

const open = (fixture) => renderFrameworkPage(PricingPackaging, { route: "pricing-packaging", type: "pricing_packaging", fixture });

standardPageTests({
  Page: PricingPackaging,
  route: "pricing-packaging",
  type: "pricing_packaging",
  full,
  edit: {
    name: "changing one tier's price",
    run: async (s) => fireEvent.change(s.getByRole("spinbutton", { name: "Price a month, Team" }), { target: { value: "49" } }),
    paths: ["tiers.1.price"],
    expect: (saved) => expect(saved.tiers[1].price).toBe(49),
  },
});

test("leads with recurring revenue and the tier that brings most of it", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Recurring revenue" });
  expect(answer).toHaveTextContent("$82,800 a month");
  expect(answer).toHaveTextContent("Team");
});

test("toggling one of our features saves only that feature", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "We have SSO / SAML" }));
  await act(() => new Promise((r) => setTimeout(r, 650)));
  const { lastSavedData, expectOriginalFieldsKept } = await import("../test/pageKit");
  const saved = lastSavedData();
  expect(saved.ourFeatures["SSO / SAML"]).toBe(true);
  expectOriginalFieldsKept(full, saved, ["ourFeatures.SSO / SAML"]);
});

test("an empty document shows the sample tiers and saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("spinbutton", { name: "Price a month, Seed" })).toBeInTheDocument();
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});
