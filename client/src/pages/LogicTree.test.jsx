import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/logic_tree";
import LogicTree from "./LogicTree";

const open = (fixture) => renderFrameworkPage(LogicTree, { route: "logic-tree", type: "logic_tree", fixture });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: LogicTree,
  route: "logic-tree",
  type: "logic_tree",
  full,
  edit: {
    name: "choosing Symptom-driven",
    run: async (s) => fireEvent.click(s.getByRole("radio", { name: "Symptom-driven" })),
    paths: ["mode"],
    expect: (saved) => expect(saved.mode).toBe("symptom"),
  },
});

test("leads with tree health and plain checks, with no scan button", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Tree health" });
  expect(answer).toHaveTextContent("Optimal");
  expect(answer).toHaveTextContent(/Path coverage \d+%/);
  expect(screen.getByRole("list", { name: "Tree checks" })).toHaveTextContent("Branches don't repeat");
  expect(screen.queryByText(/Diagnostic|Scan/)).toBeNull();
});

test("choosing a type keeps the nodes and the last scan time", async () => {
  open({ ...full, mode: "symptom" });
  await frameReady();
  fireEvent.click(screen.getByRole("radio", { name: "Decision-driven" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.mode).toBe("decision");
  expect(saved.nodes).toEqual(full.nodes);
  expect(saved.lastScanAt).toBe(full.lastScanAt);
});

test("an unknown mode shows Symptom-driven and doesn't save", async () => {
  open({ ...full, mode: "weird" });
  await frameReady();
  expect(screen.getByRole("radio", { name: "Symptom-driven" })).toHaveAttribute("aria-checked", "true");
  await wait();
  expectNoSaveOnOpen();
});
