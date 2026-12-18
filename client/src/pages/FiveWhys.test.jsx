import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept } from "../test/pageKit";
import { full } from "../fixtures/five_whys";
import FiveWhys from "./FiveWhys";

const open = (fixture, planName) => renderFrameworkPage(FiveWhys, { route: "five-whys", type: "five_whys", fixture, planName });
const wait = () => new Promise((r) => setTimeout(r, 650));

standardPageTests({
  Page: FiveWhys,
  route: "five-whys",
  type: "five_whys",
  full,
  edit: {
    name: "editing why 3",
    run: async (s) => fireEvent.change(s.getByLabelText("Why 3"), { target: { value: "The courier changed terms." } }),
    paths: ["whys.2.text"],
    expect: (saved) => expect(saved.whys[2].text).toBe("The courier changed terms."),
  },
});

test("leads with the root cause and how deep it goes", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Root cause" });
  expect(answer).toHaveTextContent("No one owns reviewing courier contract changes");
});

test("without a root cause it shows the deepest answer so far", async () => {
  open({ ...full, rootCause: "" });
  await frameReady();
  const answer = screen.getByRole("region", { name: "Root cause" });
  expect(answer).toHaveTextContent("Deepest answer so far: We accepted their new contract");
  expect(answer).toHaveTextContent("4 of 5 whys answered");
});

test("each why quotes the line above it", async () => {
  open(full);
  await frameReady();
  expect(screen.getByText(`Why did "${full.whys[0].text}" happen?`)).toBeInTheDocument();
  expect(screen.getByText(`Why did "${full.problem}" happen?`)).toBeInTheDocument();
});

test("asking another why appends a sixth and keeps the five", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Ask another why" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.whys).toHaveLength(6);
  expect(saved.whys[5].text).toBe("");
  expectOriginalFieldsKept(full, saved, []);
});

test("the coach fills the first empty why", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_why", payload: { text: "Procurement had no checklist." } }, "Add as the next why");
  expect(lastSavedData().whys[4].text).toBe("Procurement had no checklist.");
});
