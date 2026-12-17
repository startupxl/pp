import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { test, expect, vi, beforeEach } from "vitest";
import { frameworks } from "../../../server/seed.js";

vi.mock("../api", () => ({
  api: { getFrameworks: vi.fn(), aiRecommend: vi.fn(), listDocuments: vi.fn(), getSessions: vi.fn() },
}));
vi.mock("../hooks/usePlan", () => ({ usePlan: vi.fn() }));
vi.mock("../AuthContext", () => ({ useAuth: () => ({ user: { email: "a@b.co" }, logout: vi.fn() }) }));
vi.mock("../startTool", async (orig) => ({ ...(await orig()), startFrameworkSession: vi.fn() }));

import { api } from "../api";
import { usePlan } from "../hooks/usePlan";
import { startFrameworkSession } from "../startTool";
import Home from "./Home";

const renderHome = () => render(<MemoryRouter><Home /></MemoryRouter>);

async function ask(text) {
  const box = await screen.findByRole("textbox", { name: "Describe your problem" });
  await userEvent.clear(box);
  await userEvent.type(box, text);
  await userEvent.click(screen.getByRole("button", { name: "Suggest frameworks" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  usePlan.mockReturnValue({ loading: false, plan: "free", aiIncluded: false });
  api.getFrameworks.mockResolvedValue({ frameworks });
  api.listDocuments.mockResolvedValue({
    documents: [
      { id: 1, type: "burn_rate", title: "Runway after the hire", updatedAt: "2026-12-14T10:00:00Z" },
      { id: 2, type: "issue_tree", title: "Why are sign-ups down?", updatedAt: "2026-12-16T10:00:00Z" },
      { id: 3, type: "lean_canvas", title: "Night-shift meal kits", updatedAt: "2026-12-13T10:00:00Z" },
      { id: 4, type: "okr", title: "Q1 goals", updatedAt: "2026-12-01T10:00:00Z" },
    ],
  });
  api.getSessions.mockResolvedValue({ sessions: [] });
});

test("Free plan suggests from keywords and never calls the AI", async () => {
  renderHome();
  await ask("how long will our cash last");
  const list = await screen.findByRole("list", { name: "Suggested frameworks" });
  expect(within(list).getAllByRole("listitem")).toHaveLength(3);
  expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("Burn Rate & Runway");
  expect(api.aiRecommend).not.toHaveBeenCalled();
});

test("Pro plan asks the AI and shows its picks with its reasons", async () => {
  usePlan.mockReturnValue({ loading: false, plan: "pro", aiIncluded: true });
  api.aiRecommend.mockResolvedValue({ recommendations: [{ tool: "unit_economics", name: "Unit Economics Workshop", why: "See what a price change does to margin." }] });
  renderHome();
  await ask("raise prices");
  expect(api.aiRecommend).toHaveBeenCalledWith({ situation: "raise prices" });
  const list = await screen.findByRole("list", { name: "Suggested frameworks" });
  expect(list).toHaveTextContent("Unit Economics Workshop");
  expect(list).toHaveTextContent("See what a price change does to margin.");
});

test("Pro plan falls back to keywords when the AI fails", async () => {
  usePlan.mockReturnValue({ loading: false, plan: "pro", aiIncluded: true });
  api.aiRecommend.mockRejectedValue(Object.assign(new Error("limit"), { status: 429 }));
  renderHome();
  await ask("how long will our cash last");
  const list = await screen.findByRole("list", { name: "Suggested frameworks" });
  expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("Burn Rate & Runway");
});

test("an example fills the box and suggests", async () => {
  renderHome();
  await userEvent.click(await screen.findByRole("button", { name: "How long will our cash last?" }));
  expect(screen.getByRole("textbox", { name: "Describe your problem" })).toHaveValue("How long will our cash last?");
  expect(await screen.findByRole("list", { name: "Suggested frameworks" })).toHaveTextContent("Burn Rate & Runway");
});

test("starting a suggestion creates the document", async () => {
  renderHome();
  await ask("how long will our cash last");
  await userEvent.click(await screen.findByRole("button", { name: "Start Burn Rate & Runway" }));
  expect(startFrameworkSession).toHaveBeenCalledWith(expect.any(Function), expect.objectContaining({ tool: "burn_rate" }));
});

test("pick up where you left off shows the three newest items", async () => {
  renderHome();
  const section = await screen.findByRole("region", { name: "Pick up where you left off" });
  await waitFor(() => expect(within(section).getAllByRole("article")).toHaveLength(3));
  const cards = within(section).getAllByRole("article");
  expect(cards[0]).toHaveTextContent("Why are sign-ups down?");
  expect(within(cards[0]).getByRole("link")).toHaveAttribute("href", "/issue-tree/2");
  expect(section).not.toHaveTextContent("Q1 goals");
});

test("seven goal tiles link to the library filtered by goal", async () => {
  renderHome();
  const section = await screen.findByRole("region", { name: "Browse by goal" });
  const links = within(section).getAllByRole("link").filter((a) => a.getAttribute("href").startsWith("/library?goal="));
  expect(links).toHaveLength(7);
  expect(links[2]).toHaveAttribute("href", "/library?goal=money");
  expect(links[2]).toHaveTextContent("Plan the money");
});
