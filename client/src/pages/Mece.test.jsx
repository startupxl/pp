import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach } from "../test/pageKit";
import { full } from "../fixtures/mece";
import Mece from "./Mece";

const open = (fixture, planName) => renderFrameworkPage(Mece, { route: "mece", type: "mece", fixture, planName });

standardPageTests({
  Page: Mece,
  route: "mece",
  type: "mece",
  full,
  edit: {
    name: "editing a branch",
    run: async (s) => {
      fireEvent.doubleClick(s.getByRole("treeitem", { name: "Costs" }));
      const box = s.getByRole("textbox", { name: "Node text" });
      fireEvent.change(box, { target: { value: "Cost of goods" } });
      fireEvent.blur(box);
    },
    paths: ["nodes.3.text"],
    expect: (saved) => expect(saved.nodes[3].text).toBe("Cost of goods"),
  },
});

test("names what to fix", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "MECE check" });
  expect(answer).toHaveTextContent("1 thing to fix");
  expect(answer).toHaveTextContent('Only one branch under "Revenue"');
  expect(screen.queryByRole("button", { name: /Run Audit/i })).toBeNull();
});

test("a brand-new document starts with the question", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("treeitem", { name: "What is the core problem we're decomposing?" })).toBeInTheDocument();
});

test("the coach adds a branch under the named parent", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_branch", payload: { text: "Fewer annual plans", parentText: "revenue" } }, "Add as a branch");
  expect(lastSavedData().nodes.at(-1)).toMatchObject({ text: "Fewer annual plans", parentId: "r" });
});
