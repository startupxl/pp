import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, expectOriginalFieldsKept } from "../test/pageKit";
import { full } from "../fixtures/systems_thinking";
import SystemsThinking from "./SystemsThinking";

const open = (fixture) => renderFrameworkPage(SystemsThinking, { route: "systems-thinking", type: "systems_thinking", fixture });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: SystemsThinking,
  route: "systems-thinking",
  type: "systems_thinking",
  full,
  edit: {
    name: "moving a node with the arrow keys",
    run: async (s) => fireEvent.keyDown(s.getByRole("button", { name: /^Agent burnout, stock/ }), { key: "ArrowRight" }),
    paths: ["nodes.2.x"],
    expect: (saved) => expect(saved.nodes[2]).toMatchObject({ x: 390, y: 260 }),
  },
});

test("leads with the leverage points", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Leverage points" })).toHaveTextContent("1");
  expect(screen.getByText("Fix the top 3 ticket causes")).toBeInTheDocument();
});

test("suggesting a leverage point keeps nodes and edges", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Suggest a leverage point" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.leveragePoints).toHaveLength(2);
  expectOriginalFieldsKept(full, saved, ["leveragePoints"]);
});

test("connections can be added without a mouse", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByRole("combobox", { name: "From" }), { target: { value: "n3" } });
  fireEvent.change(screen.getByRole("combobox", { name: "To" }), { target: { value: "n2" } });
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  await wait();
  expect(lastSavedData().edges.at(-1)).toMatchObject({ from: "n3", to: "n2", loop: "reinforcing" });
});
