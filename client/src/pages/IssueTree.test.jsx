import { screen, within, act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { test, expect, vi, afterEach } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { renderFrameworkPage, expectNoSaveOnOpen, expectOriginalFieldsKept, lastSavedData } from "../test/pageKit";
import { full, sparse } from "../fixtures/issue_tree";
import IssueTree from "./IssueTree";

const open = (fixture, opts = {}) => renderFrameworkPage(IssueTree, { route: "issue-tree", type: "issue_tree", fixture, ...opts });
const node = (text) => screen.getByRole("treeitem", { name: new RegExp(text) });
const flush = () => act(() => vi.advanceTimersByTimeAsync(600));

afterEach(() => vi.useRealTimers());

test("renders the full fixture with branches and test tags", async () => {
  open(full);
  expect(await screen.findByText("Why are trial sign-ups down 18% since July?")).toBeInTheDocument();
  expect(within(node("Paid search budget cut")).getByText("Test it")).toBeInTheDocument();
  expect(within(node("Organic traffic flat")).getByText("Ruled out")).toBeInTheDocument();
});

test("renders an old document whose nodes have no positions", async () => {
  open(sparse);
  expect(await screen.findByText("How can we increase operating margin by 15%?")).toBeInTheDocument();
});

test("opening saves nothing", async () => {
  open(full);
  await screen.findByText("Why are trial sign-ups down 18% since July?");
  await act(() => new Promise((r) => setTimeout(r, 700)));
  expectNoSaveOnOpen();
});

test("editing a node's text saves and keeps every other field", async () => {
  open(full);
  await screen.findByText("We're counting differently");
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fireEvent.doubleClick(node("We're counting differently"));
  const box = screen.getByRole("textbox", { name: "Node text" });
  fireEvent.change(box, { target: { value: "GA4 and CRM count trials differently" } });
  fireEvent.blur(box);
  await flush();
  const saved = lastSavedData();
  expect(saved.nodes.find((n) => n.id === "c").text).toBe("GA4 and CRM count trials differently");
  expectOriginalFieldsKept(full, saved, ["nodes.6.text"]);
});

test("marking Test it sets status on that node only", async () => {
  open(full);
  await screen.findByText("We're counting differently");
  vi.useFakeTimers({ shouldAdvanceTime: true });
  fireEvent.mouseDown(node("We're counting differently"));
  fireEvent.click(screen.getByRole("button", { name: "Test it" }));
  await flush();
  const saved = lastSavedData();
  expect(saved.nodes.find((n) => n.id === "c").status).toBe("test");
  expectOriginalFieldsKept(full, saved);
});

test("Tab while typing in a node adds a child; Enter adds a sibling", async () => {
  open(full);
  await screen.findByText("We're counting differently");
  fireEvent.doubleClick(node("We're counting differently"));
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Node text" }), { key: "Tab" });
  let box = screen.getByRole("textbox", { name: "Node text" });
  expect(box).toHaveValue("");
  fireEvent.change(box, { target: { value: "Trials counted at email confirm" } });
  fireEvent.keyDown(box, { key: "Enter" });
  box = screen.getByRole("textbox", { name: "Node text" });
  fireEvent.change(box, { target: { value: "Bots filtered since July" } });
  fireEvent.blur(box);
  const child = screen.getByRole("treeitem", { name: /Trials counted at email confirm/ });
  const sibling = screen.getByRole("treeitem", { name: /Bots filtered since July/ });
  expect(child).toHaveAttribute("data-parent", "c");
  expect(sibling).toHaveAttribute("data-parent", "c");
});

test("applying the coach's add_branch suggestion adds a branch under the root", async () => {
  open(full, { planName: "pro" });
  const { mockApi } = await import("../test/pageKit");
  mockApi.aiCoach.mockResolvedValue({
    reply: "One gap.",
    suggestions: [{ id: "s1", title: "Add seasonality", body: "Sign-ups dip every summer.", action: { type: "add_branch", payload: { text: "Seasonal dip, same as last summer" } } }],
  });
  await screen.findByText("We're counting differently");
  await userEvent.click(screen.getByRole("tab", { name: "Coach" }));
  await userEvent.click(screen.getByRole("button", { name: "Check my work" }));
  await userEvent.click(await screen.findByRole("button", { name: "Add as a branch" }));
  expect(screen.getByRole("treeitem", { name: /Seasonal dip/ })).toHaveAttribute("data-parent", "root");
});

test("steps follow progress", async () => {
  const { unmount } = open(sparse);
  await screen.findByText("How can we increase operating margin by 15%?");
  const bar = screen.getByRole("navigation", { name: "Steps" });
  expect(within(bar).getByRole("button", { name: /Frame the question/ })).toHaveAttribute("aria-current", "step");
  unmount();
  open(full);
  await screen.findByText("We're counting differently");
  const bar2 = screen.getByRole("navigation", { name: "Steps" });
  expect(within(bar2).getByRole("button", { name: /Frame the question/ })).toHaveTextContent("done");
  expect(within(bar2).getByRole("button", { name: /Pick what to test/ })).toHaveTextContent("done");
});

test("Backspace on a node with sub-points asks first, and Cancel keeps the whole branch", async () => {
  open(full);
  await screen.findByText("Paid search budget cut in June");
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const branch = node("Fewer people reach the sign-up page");
  fireEvent.keyDown(branch, { key: "Backspace" });
  expect(confirm).toHaveBeenCalledWith(expect.stringMatching(/and its 2 sub-points/));
  expect(node("Paid search budget cut in June")).toBeInTheDocument();
  confirm.mockRestore();
});

test("Backspace on a single point with nothing under it removes just that point", async () => {
  open(full);
  await screen.findByText("Paid search budget cut in June");
  const confirm = vi.spyOn(window, "confirm");
  fireEvent.keyDown(node("Paid search budget cut in June"), { key: "Backspace" });
  expect(confirm).not.toHaveBeenCalled();
  expect(screen.queryByRole("treeitem", { name: /Paid search budget cut/ })).not.toBeInTheDocument();
  expect(node("Organic traffic flat")).toBeInTheDocument();
  confirm.mockRestore();
});

test("Escape while editing an existing node with no text never deletes its branch", async () => {
  const old = { nodes: [{ id: "root", text: "Why?", parentId: null }, { id: "m", text: "", parentId: "root" }, { id: "k", text: "Child point", parentId: "m" }] };
  open(old);
  await screen.findByText("Child point");
  const empty = screen.getAllByRole("treeitem").find((el) => el.dataset.parent === "root");
  fireEvent.doubleClick(empty);
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Node text" }), { key: "Escape" });
  expect(node("Child point")).toBeInTheDocument();
  expect(screen.getAllByRole("treeitem")).toHaveLength(3);
});
