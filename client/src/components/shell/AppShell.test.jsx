import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { test, expect, vi, beforeEach } from "vitest";

vi.mock("../../api", () => ({
  api: { listDocuments: vi.fn(), getSessions: vi.fn() },
}));
vi.mock("../../hooks/usePlan", () => ({ usePlan: vi.fn() }));
vi.mock("../../AuthContext", () => ({ useAuth: () => ({ user: { email: "a@b.co" }, logout: vi.fn() }) }));

import { api } from "../../api";
import { usePlan } from "../../hooks/usePlan";
import AppShell from "./AppShell";
import { routeFor } from "../../catalog/routes";

function renderAt(path = "/library", props = {}) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppShell {...props}><p>page body</p></AppShell>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  usePlan.mockReturnValue({ loading: false, plan: "free", aiIncluded: false });
  api.listDocuments.mockResolvedValue({
    documents: [
      { id: 1, type: "burn_rate", title: "Runway after the hire", updatedAt: "2026-12-10T10:00:00Z" },
      { id: 2, type: "issue_tree", title: "Why are sign-ups down?", updatedAt: "2026-12-16T10:00:00Z" },
    ],
  });
  api.getSessions.mockResolvedValue({
    sessions: [{ id: 5, title: "Q1 SWOT", committed: false, updatedAt: "2026-12-12T10:00:00Z" }],
  });
});

test("the current section is marked in the sidebar", () => {
  renderAt("/library");
  const nav = screen.getByRole("navigation", { name: "Main" });
  expect(within(nav).getByRole("link", { name: /Library/ })).toHaveAttribute("aria-current", "page");
  expect(within(nav).getByRole("link", { name: /Home/ })).not.toHaveAttribute("aria-current");
  expect(screen.getByText("page body")).toBeInTheDocument();
});

test("Free plan shows the plan card with a link to plans", () => {
  renderAt();
  expect(screen.getByText("AI coach comes with Pro.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "See plans" })).toHaveAttribute("href", "/billing");
});

test("Pro plan shows the plan name and no upgrade link", () => {
  usePlan.mockReturnValue({ loading: false, plan: "pro", aiIncluded: true });
  renderAt();
  expect(screen.getByText("Pro plan")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "See plans" })).not.toBeInTheDocument();
});

test("collapsing the sidebar is remembered", async () => {
  renderAt();
  await userEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
  expect(localStorage.getItem("pp.sidebar")).toBe("collapsed");
  expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
});

test("recent work lists documents and sessions, newest first, linked to their pages", async () => {
  renderAt();
  const recent = await screen.findByRole("list", { name: "Recent" });
  await waitFor(() => expect(within(recent).getAllByRole("link")).toHaveLength(3));
  const links = within(recent).getAllByRole("link");
  expect(links[0]).toHaveTextContent("Why are sign-ups down?");
  expect(links[0]).toHaveTextContent("Issue Tree");
  expect(links[0]).toHaveAttribute("href", "/issue-tree/2");
  expect(links[1]).toHaveAttribute("href", "/workshop/5");
  expect(links[2]).toHaveAttribute("href", "/burn-rate/1");
});

test("routeFor sends committed SWOT sessions to their dashboard", () => {
  expect(routeFor({ kind: "session", id: 9, committed: true })).toBe("/dashboard/9");
  expect(routeFor({ kind: "document", id: 3, type: "lean_canvas" })).toBe("/lean-canvas/3");
});

test("phones get a bottom bar with the main sections", () => {
  renderAt("/work");
  const bar = screen.getByRole("navigation", { name: "Sections" });
  expect(within(bar).getByRole("link", { name: /My work/ })).toHaveAttribute("aria-current", "page");
  expect(within(bar).getByRole("link", { name: /Account/ })).toHaveAttribute("href", "/account");
});
