import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach } from "../test/pageKit";
import { full } from "../fixtures/star_framework";
import StarFramework from "./StarFramework";

const open = (fixture, planName) => renderFrameworkPage(StarFramework, { route: "star-framework", type: "star_framework", fixture, planName });

standardPageTests({
  Page: StarFramework,
  route: "star-framework",
  type: "star_framework",
  full,
  edit: {
    name: "editing Action",
    run: async (s) => fireEvent.change(s.getByLabelText("Action"), { target: { value: "I led it." } }),
    paths: ["action"],
    expect: (saved) => expect(saved.action).toBe("I led it."),
  },
});

test("leads with the impact score and grade", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Impact score" });
  expect(answer).toHaveTextContent(/\d+ \/ 100/);
  expect(screen.getByRole("region", { name: "Your story" })).toHaveTextContent("We moved 41,000 subscriptions");
});

test("an empty story shows a dash, not 0", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("region", { name: "Impact score" })).toHaveTextContent("—");
});

test("adding to Action keeps what's there", async () => {
  open({ ...full, action: "I led it." }, "pro");
  await frameReady();
  await applyCoach({ type: "add_to_beat", payload: { beat: "action", text: "Then I trained the team." } }, "Add to this part");
  expect(lastSavedData().action).toBe("I led it.\n\nThen I trained the team.");
});

test("a suggestion for an unknown part isn't applied", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_to_beat", payload: { beat: "moral", text: "x" } }, "Add to this part");
  expect(screen.getByText(/couldn't be added automatically/i)).toBeInTheDocument();
});
