import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/risk_assessment";
import RiskAssessment from "./RiskAssessment";

const open = (fixture) => renderFrameworkPage(RiskAssessment, { route: "risk-assessment", type: "risk_assessment", fixture });

standardPageTests({
  Page: RiskAssessment,
  route: "risk-assessment",
  type: "risk_assessment",
  full,
  edit: {
    name: "setting one risk's owner",
    run: async (s) => fireEvent.change(s.getByRole("textbox", { name: "Owner, Support queue overload in week one" }), { target: { value: "Lee" } }),
    paths: ["risks.3.owner"],
    expect: (saved) => expect(saved.risks[3].owner).toBe("Lee"),
  },
});

test("leads with the highest-scoring risk and places risks on the heat map", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Top risk" })).toHaveTextContent("Fraud losses above 0.5% of volume");
  expect(screen.getByRole("cell", { name: /Likelihood 4, impact 5: 1 risk/ })).toHaveTextContent("1");
});

test("an empty document shows the sample risks and saves nothing", async () => {
  open({});
  await frameReady();
  expect(screen.getAllByText(/Cloud Infrastructure Latency/).length).toBeGreaterThan(0);
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});
