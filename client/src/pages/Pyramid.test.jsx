import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach } from "../test/pageKit";
import { full } from "../fixtures/pyramid";
import Pyramid from "./Pyramid";

const open = (fixture, planName) => renderFrameworkPage(Pyramid, { route: "pyramid", type: "pyramid", fixture, planName });
const wait = () => new Promise((r) => setTimeout(r, 650));

standardPageTests({
  Page: Pyramid,
  route: "pyramid",
  type: "pyramid",
  full: { ...full, arguments: full.arguments.map((a, i) => (i === 2 ? { ...a, evidence: [{ id: "e4", text: "Payback model v2" }, { id: "e5", text: "UK conversion 4.1%" }] } : a)) },
  edit: {
    name: "editing evidence 2 of argument 3",
    run: async (s) => fireEvent.change(s.getByLabelText("Evidence 3.2"), { target: { value: "UK conversion 4.3%" } }),
    paths: ["arguments.2.evidence.1.text"],
    expect: (saved) => expect(saved.arguments[2].evidence[1].text).toBe("UK conversion 4.3%"),
  },
});

test("leads with readiness and the logic check", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Readiness" })).toHaveTextContent("88 %");
  const checks = screen.getByRole("list", { name: "Logic check" });
  expect(checks).toHaveTextContent("Every argument has evidence");
  expect(checks).toHaveTextContent("Not yet");
  expect(screen.queryByText(/Save Draft|Export Slides/)).toBeNull();
});

test("removes the second of two identical evidence lines", async () => {
  const twins = { ...full, arguments: [{ ...full.arguments[0], evidence: [{ id: "a", text: "Same" }, { id: "b", text: "Same" }] }] };
  open(twins);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove evidence 1.2" }));
  await wait();
  expect(lastSavedData().arguments[0].evidence).toEqual([{ id: "a", text: "Same" }]);
});

test("adding evidence appends a blank line to that argument", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add evidence to argument 3" }));
  await wait();
  expect(lastSavedData().arguments[2].evidence).toEqual([{ id: expect.any(String), text: "" }]);
});

test("the coach adds evidence to the argument it names", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_evidence", payload: { argument: "financial feasibility", text: "CAC £1,900 in the UK" } }, "Add as evidence");
  expect(lastSavedData().arguments[2].evidence.at(-1)).toMatchObject({ text: "CAC £1,900 in the UK" });
});
