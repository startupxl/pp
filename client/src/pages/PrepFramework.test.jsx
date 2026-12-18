import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach } from "../test/pageKit";
import { full } from "../fixtures/prep_framework";
import PrepFramework from "./PrepFramework";

const open = (fixture, planName) => renderFrameworkPage(PrepFramework, { route: "prep-framework", type: "prep_framework", fixture, planName });

standardPageTests({
  Page: PrepFramework,
  route: "prep-framework",
  type: "prep_framework",
  full,
  edit: {
    name: "editing the example",
    run: async (s) => fireEvent.change(s.getByLabelText("An example"), { target: { value: "Clinic Co. halved churn." } }),
    paths: ["example"],
    expect: (saved) => expect(saved.example).toBe("Clinic Co. halved churn."),
  },
});

test("leads with credibility and the short version", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Credibility" })).toHaveTextContent(/\d+ %/);
  expect(screen.getByRole("region", { name: "Short version" })).toHaveTextContent("two months free");
});

test("the coach adds to Your point again", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_to_beat", payload: { beat: "reinforcePoint", text: "Owner: Priya." } }, "Add to this part");
  expect(lastSavedData().reinforcePoint).toBe(`${full.reinforcePoint}\n\nOwner: Priya.`);
});
