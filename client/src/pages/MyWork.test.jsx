import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { test, expect, vi, beforeEach } from "vitest";

vi.mock("../api", () => ({
  api: {
    listDocuments: vi.fn(), getSessions: vi.fn(),
    updateDocument: vi.fn(), updateSession: vi.fn(),
    deleteDocument: vi.fn(), deleteSession: vi.fn(),
  },
}));
vi.mock("../hooks/usePlan", () => ({ usePlan: () => ({ loading: false, plan: "free", aiIncluded: false }) }));
vi.mock("../AuthContext", () => ({ useAuth: () => ({ user: { email: "a@b.co" }, logout: vi.fn() }) }));

import { api } from "../api";
import MyWork from "./MyWork";

const renderPage = () => render(<MemoryRouter initialEntries={["/work"]}><MyWork /></MemoryRouter>);
const rows = () => within(screen.getByRole("list", { name: "Your work" })).getAllByRole("listitem");

beforeEach(() => {
  vi.clearAllMocks();
  api.listDocuments.mockResolvedValue({
    documents: [
      { id: 1, type: "burn_rate", title: "Runway after the hire", updatedAt: "2026-12-14T10:00:00Z" },
      { id: 2, type: "issue_tree", title: "Why are sign-ups down?", updatedAt: "2026-12-16T10:00:00Z" },
    ],
  });
  api.getSessions.mockResolvedValue({ sessions: [{ id: 7, title: "Q1 SWOT", committed: true, updatedAt: "2026-12-15T10:00:00Z" }] });
  api.updateDocument.mockResolvedValue({});
  api.updateSession.mockResolvedValue({});
  api.deleteDocument.mockResolvedValue(null);
  api.deleteSession.mockResolvedValue(null);
});

test("lists documents and sessions together, newest first, linked to their pages", async () => {
  renderPage();
  await screen.findByRole("list", { name: "Your work" });
  expect(rows().map((r) => within(r).getByRole("link").textContent)).toEqual(["Why are sign-ups down?", "Q1 SWOT", "Runway after the hire"]);
  expect(within(rows()[1]).getByRole("link")).toHaveAttribute("href", "/dashboard/7");
  expect(screen.getByText("3 items")).toBeInTheDocument();
});

test("search filters by title", async () => {
  renderPage();
  await screen.findByRole("list", { name: "Your work" });
  await userEvent.type(screen.getByRole("searchbox", { name: "Search your work" }), "runway");
  expect(rows()).toHaveLength(1);
});

test("the framework filter narrows the list", async () => {
  renderPage();
  await screen.findByRole("list", { name: "Your work" });
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Framework" }), "Issue Tree Builder");
  expect(rows()).toHaveLength(1);
  expect(rows()[0]).toHaveTextContent("Why are sign-ups down?");
});

test("rename saves on Enter for documents and sessions", async () => {
  renderPage();
  await screen.findByRole("list", { name: "Your work" });
  await userEvent.click(screen.getByRole("button", { name: "Rename Runway after the hire" }));
  const input = screen.getByRole("textbox", { name: "New name" });
  await userEvent.clear(input);
  await userEvent.type(input, "Runway v2{Enter}");
  expect(api.updateDocument).toHaveBeenCalledWith(1, { title: "Runway v2" });
  expect(await screen.findByRole("link", { name: "Runway v2" })).toBeInTheDocument();
  await userEvent.click(document.body);
  expect(api.updateDocument).toHaveBeenCalledTimes(1);

  await userEvent.click(screen.getByRole("button", { name: "Rename Q1 SWOT" }));
  await userEvent.type(screen.getByRole("textbox", { name: "New name" }), " review{Enter}");
  expect(api.updateSession).toHaveBeenCalledWith(7, { title: "Q1 SWOT review" });
});

test("Escape cancels a rename", async () => {
  renderPage();
  await screen.findByRole("list", { name: "Your work" });
  await userEvent.click(screen.getByRole("button", { name: "Rename Q1 SWOT" }));
  await userEvent.type(screen.getByRole("textbox", { name: "New name" }), "x{Escape}");
  expect(api.updateSession).not.toHaveBeenCalled();
  expect(screen.getByRole("link", { name: "Q1 SWOT" })).toBeInTheDocument();
});

test("delete asks first, naming the item, then removes it", async () => {
  renderPage();
  await screen.findByRole("list", { name: "Your work" });
  await userEvent.click(screen.getByRole("button", { name: "Delete Why are sign-ups down?" }));
  const dialog = screen.getByRole("alertdialog", { name: "Delete “Why are sign-ups down?”?" });
  await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
  expect(api.deleteDocument).not.toHaveBeenCalled();

  await userEvent.click(screen.getByRole("button", { name: "Delete Why are sign-ups down?" }));
  await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }));
  expect(api.deleteDocument).toHaveBeenCalledWith(2);
  await waitFor(() => expect(rows()).toHaveLength(2));
});

test("empty state points to Home and the Library", async () => {
  api.listDocuments.mockResolvedValue({ documents: [] });
  api.getSessions.mockResolvedValue({ sessions: [] });
  renderPage();
  expect(await screen.findByText("Nothing here yet. Start from Home or the Library.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open the library" })).toHaveAttribute("href", "/library");
});
