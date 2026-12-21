import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { test, expect, vi, beforeEach } from "vitest";
import { frameworks } from "../../../server/seed.js";

vi.mock("../api", () => ({
  api: { getFrameworks: vi.fn(), listDocuments: vi.fn(), getSessions: vi.fn(), createDocument: vi.fn() },
}));
vi.mock("../hooks/usePlan", () => ({ usePlan: vi.fn() }));
vi.mock("../AuthContext", () => ({ useAuth: () => ({ user: { email: "a@b.co" }, logout: vi.fn() }) }));
vi.mock("../startTool", async (orig) => ({ ...(await orig()), startFrameworkSession: vi.fn() }));

import { api } from "../api";
import { usePlan } from "../hooks/usePlan";
import { startFrameworkSession } from "../startTool";
import Library from "./Library";
import { FRAMEWORK_META } from "../catalog/frameworkMeta";

function Where() {
  return <output data-testid="where">{useLocation().search}</output>;
}
const renderAt = (path = "/library") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/library" element={<><Library /><Where /></>} /></Routes>
    </MemoryRouter>
  );
const cards = () => within(screen.getByRole("list", { name: "Frameworks" })).getAllByRole("listitem");

beforeEach(() => {
  vi.clearAllMocks();
  usePlan.mockReturnValue({ loading: false, plan: "free", aiIncluded: false });
  api.getFrameworks.mockResolvedValue({ frameworks });
  api.listDocuments.mockResolvedValue({ documents: [] });
  api.getSessions.mockResolvedValue({ sessions: [] });
});

test("shows every framework with the count", async () => {
  renderAt();
  expect(await screen.findByText(`${frameworks.length} frameworks. Pick by what you need to get done.`)).toBeInTheDocument();
  expect(cards()).toHaveLength(frameworks.length);
});

test("search ranks the best match first", async () => {
  renderAt();
  await screen.findByRole("list", { name: "Frameworks" });
  await userEvent.type(screen.getByRole("searchbox", { name: "Search frameworks" }), "runway");
  expect(cards()[0]).toHaveTextContent("Burn Rate & Runway");
});

test("a goal chip filters to that goal, shows its count and updates the URL", async () => {
  renderAt();
  await screen.findByRole("list", { name: "Frameworks" });
  const money = frameworks.filter((f) => FRAMEWORK_META[f.tool].goal === "money").length;
  const chip = screen.getByRole("button", { name: `Plan the money ${money}` });
  await userEvent.click(chip);
  expect(chip).toHaveAttribute("aria-pressed", "true");
  expect(cards()).toHaveLength(money);
  expect(screen.getByTestId("where")).toHaveTextContent("?goal=money");
});

test("?goal= in the URL preselects the goal", async () => {
  renderAt("/library?goal=team");
  await screen.findByRole("list", { name: "Frameworks" });
  expect(screen.getByRole("button", { name: /^Lead and grow a team/ })).toHaveAttribute("aria-pressed", "true");
});

test("Free users see which frameworks have the coach on Pro; Pro users don't", async () => {
  const { unmount } = renderAt();
  await screen.findByRole("list", { name: "Frameworks" });
  expect(within(cards()[0]).getByText("Coach on Pro")).toBeInTheDocument();
  unmount();
  usePlan.mockReturnValue({ loading: false, plan: "pro", aiIncluded: true });
  renderAt();
  await screen.findByRole("list", { name: "Frameworks" });
  expect(screen.queryByText("Coach on Pro")).not.toBeInTheDocument();
});

test("Preview explains the framework without creating anything, and can start it", async () => {
  renderAt();
  await screen.findByRole("list", { name: "Frameworks" });
  await userEvent.click(screen.getByRole("button", { name: "Preview Burn Rate & Runway" }));
  const dialog = screen.getByRole("dialog", { name: "Burn Rate & Runway" });
  expect(within(dialog).getByText("When to use it")).toBeInTheDocument();
  expect(within(dialog).getByText("What good looks like")).toBeInTheDocument();
  expect(api.createDocument).not.toHaveBeenCalled();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Preview Burn Rate & Runway" }));
  await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Start this framework" }));
  expect(startFrameworkSession).toHaveBeenCalledWith(expect.any(Function), expect.objectContaining({ tool: "burn_rate" }));
});

test("Start on a card starts that framework", async () => {
  renderAt();
  await screen.findByRole("list", { name: "Frameworks" });
  await userEvent.click(screen.getByRole("button", { name: "Start Lean Canvas Workshop" }));
  expect(startFrameworkSession).toHaveBeenCalledWith(expect.any(Function), expect.objectContaining({ tool: "lean_canvas" }));
});

test("sort A to Z orders by name", async () => {
  renderAt();
  await screen.findByRole("list", { name: "Frameworks" });
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Sort" }), "az");
  const names = cards().map((li) => within(li).getByRole("heading").textContent);
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
});
