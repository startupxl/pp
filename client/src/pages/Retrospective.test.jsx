import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData } from "../test/pageKit";
import { full } from "../fixtures/retrospective";
import Retrospective from "./Retrospective";

const open = (fixture) => renderFrameworkPage(Retrospective, { route: "retrospective", type: "retrospective", fixture });

standardPageTests({
  Page: Retrospective,
  route: "retrospective",
  type: "retrospective",
  full,
  edit: {
    name: "voting for one note",
    run: async (s) => fireEvent.click(s.getByRole("button", { name: "Vote for Hotfixing without a second reviewer" })),
    paths: ["columns.stop.1.votes"],
    expect: (saved) => expect(saved.columns.stop[1].votes).toBe(6),
  },
});

test("leads with the most-voted note and how many actions are done", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Most voted" });
  expect(answer).toHaveTextContent("Hotfixing without a second reviewer");
  expect(answer).toHaveTextContent("Stop, 5 votes");
  expect(answer).toHaveTextContent("1 of 2 actions done.");
});

test("a note can become an action", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Make Demo to a real clinic every Friday an action" }));
  await new Promise((r) => setTimeout(r, 650));
  expect(lastSavedData().actionItems.at(-1)).toMatchObject({ text: "Demo to a real clinic every Friday", done: false, priority: false, id: expect.any(String) });
});
