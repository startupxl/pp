import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach } from "../test/pageKit";
import { full } from "../fixtures/scqa";
import Scqa from "./Scqa";

const open = (fixture, planName) => renderFrameworkPage(Scqa, { route: "scqa", type: "scqa", fixture, planName, title: "Board pitch" });

standardPageTests({
  Page: Scqa,
  route: "scqa",
  type: "scqa",
  full,
  edit: {
    name: "editing the complication",
    run: async (s) => fireEvent.change(s.getByLabelText("Complication"), { target: { value: "Scotland is slow." } }),
    paths: ["complication"],
    expect: (saved) => expect(saved.complication).toBe("Scotland is slow."),
  },
});

test("leads with the story and how many parts are written", async () => {
  open({ ...full, question: "" });
  await frameReady();
  const answer = screen.getByRole("region", { name: "Your story" });
  expect(answer).toHaveTextContent("For three years we have shipped");
  expect(answer).toHaveTextContent("3 of 4 parts written");
});

test("export offers copy and email", async () => {
  const userEvent = (await import("@testing-library/user-event")).default;
  open(full);
  await frameReady();
  await userEvent.click(screen.getByRole("button", { name: "Export" }));
  expect(screen.getByRole("menuitem", { name: "Copy story" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Email as a pitch" })).toBeInTheDocument();
});

test("the coach adds to a part", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_to_part", payload: { part: "answer", text: "Cost: £80k." } }, "Add to this part");
  expect(lastSavedData().answer).toBe(`${full.answer}\n\nCost: £80k.`);
});
