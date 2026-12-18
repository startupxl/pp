import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach } from "../test/pageKit";
import { full } from "../fixtures/bluf_workshop";
import BlufWorkshop from "./BlufWorkshop";

const open = (fixture, planName) => renderFrameworkPage(BlufWorkshop, { route: "bluf-workshop", type: "bluf_workshop", fixture, planName });

standardPageTests({
  Page: BlufWorkshop,
  route: "bluf-workshop",
  type: "bluf_workshop",
  full,
  edit: {
    name: "editing the subject",
    run: async (s) => fireEvent.change(s.getByLabelText("Subject line (optional)"), { target: { value: "Approve: Q3 tooling" } }),
    paths: ["subjectLine"],
    expect: (saved) => expect(saved.subjectLine).toBe("Approve: Q3 tooling"),
  },
});

test("leads with the bottom line", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Bottom line" });
  expect(answer).toHaveTextContent("BLUF: Please approve the extra £4,200");
  expect(answer).toHaveTextContent(/Impact \d+%/);
  expect(screen.getByRole("region", { name: "Suggested subject" })).toHaveTextContent("ACTION REQUIRED:");
});

test("an empty draft tells you what to do", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("region", { name: "Bottom line" })).toHaveTextContent("Paste your draft");
});

test("the coach puts its line first", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_opening", payload: { text: "Please approve £4,200 by Friday." } }, "Put this first");
  expect(lastSavedData().draftText).toBe(`Please approve £4,200 by Friday.\n\n${full.draftText}`);
});
