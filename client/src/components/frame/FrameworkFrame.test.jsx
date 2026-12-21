import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { test, expect, vi, beforeEach } from "vitest";

vi.mock("../../api", () => ({
  api: { aiCoach: vi.fn(), aiNarrative: vi.fn(), listDocuments: vi.fn(), getSessions: vi.fn() },
}));
vi.mock("../../hooks/usePlan", () => ({ usePlan: vi.fn() }));
vi.mock("../../AuthContext", () => ({ useAuth: () => ({ user: { email: "a@b.co" }, logout: vi.fn() }) }));

import { api } from "../../api";
import { usePlan } from "../../hooks/usePlan";
import FrameworkFrame from "./FrameworkFrame";

const data = { nodes: [{ id: "root", text: "Why are sign-ups down?" }] };

function renderFrame(props = {}) {
  const handlers = { onRename: vi.fn(), onRetry: vi.fn(), onStepChange: vi.fn(), onApplySuggestion: vi.fn() };
  render(
    <MemoryRouter>
      <FrameworkFrame tool="issue_tree" title="Sign-ups tree" saveState="saved" data={data} {...handlers} {...props}>
        <input aria-label="Node text" defaultValue="Why are sign-ups down?" />
      </FrameworkFrame>
    </MemoryRouter>
  );
  return handlers;
}

const pro = () => usePlan.mockReturnValue({ loading: false, plan: "pro", aiIncluded: true });
const openCoach = () => userEvent.click(screen.getByRole("tab", { name: "Coach" }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  usePlan.mockReturnValue({ loading: false, plan: "free", aiIncluded: false });
  api.listDocuments.mockResolvedValue({ documents: [] });
  api.getSessions.mockResolvedValue({ sessions: [] });
});

test("the top bar links back to the library and names the framework", () => {
  renderFrame();
  const crumb = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect(within(crumb).getByRole("link", { name: "Library" })).toHaveAttribute("href", "/library");
  expect(screen.getByText("Issue Tree Builder")).toBeInTheDocument();
});

test("rename saves on Enter and cancels on Escape", async () => {
  const h = renderFrame();
  await userEvent.click(screen.getByRole("button", { name: "Sign-ups tree" }));
  await userEvent.type(screen.getByRole("textbox", { name: "Title" }), "x{Escape}");
  expect(h.onRename).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole("button", { name: "Sign-ups tree" }));
  const box = screen.getByRole("textbox", { name: "Title" });
  await userEvent.clear(box);
  await userEvent.type(box, "Why sign-ups fell{Enter}");
  expect(h.onRename).toHaveBeenCalledWith("Why sign-ups fell");
});

test("save status shows Saving and Saved, and Retry when a save failed", async () => {
  const { rerender } = render(
    <MemoryRouter><FrameworkFrame tool="issue_tree" title="T" saveState="saving" data={data} /></MemoryRouter>
  );
  expect(screen.getByText("Saving…")).toBeInTheDocument();
  const onRetry = vi.fn();
  rerender(<MemoryRouter><FrameworkFrame tool="issue_tree" title="T" saveState="error" onRetry={onRetry} data={data} /></MemoryRouter>);
  expect(screen.getByText("Not saved")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(onRetry).toHaveBeenCalled();
});

test("steps bar marks done and current steps and moves between them", async () => {
  const steps = [
    { key: "frame", label: "Frame the question", done: true },
    { key: "break", label: "Break it down" },
    { key: "test", label: "Pick what to test" },
  ];
  const h = renderFrame({ steps, currentStep: "break" });
  const bar = screen.getByRole("navigation", { name: "Steps" });
  expect(within(bar).getByRole("button", { name: /Break it down/ })).toHaveAttribute("aria-current", "step");
  expect(within(bar).getByRole("button", { name: /Frame the question/ })).toHaveTextContent("done");
  await userEvent.click(within(bar).getByRole("button", { name: /Pick what to test/ }));
  expect(h.onStepChange).toHaveBeenCalledWith("test");
});

test("guide shows what it is, when to use it and what good looks like", () => {
  renderFrame();
  const guide = screen.getByRole("tabpanel", { name: "Guide" });
  expect(within(guide).getByText("When to use it")).toBeInTheDocument();
  expect(within(guide).getByText("What good looks like")).toBeInTheDocument();
});

test("free plan shows guide and upgrade note only", async () => {
  renderFrame();
  await openCoach();
  expect(screen.getByText(/The AI coach comes with Pro/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "See plans" })).toHaveAttribute("href", "/billing");
  await userEvent.click(screen.getByRole("button", { name: "Export" }));
  expect(screen.queryByRole("button", { name: "Check my work" })).not.toBeInTheDocument();
  expect(screen.queryByText("Turn into a pitch")).not.toBeInTheDocument();
  expect(screen.queryByRole("textbox", { name: "Ask the coach" })).not.toBeInTheDocument();
});

test("pro check my work sends mode check with the data and allowed actions", async () => {
  pro();
  api.aiCoach.mockResolvedValue({ reply: "One gap.", suggestions: [] });
  renderFrame({ coachActions: [{ type: "add_branch", label: "Add as a branch" }] });
  await openCoach();
  await userEvent.click(screen.getByRole("button", { name: "Check my work" }));
  expect(api.aiCoach).toHaveBeenCalledWith({ tool: "issue_tree", mode: "check", data, title: "Sign-ups tree", allowedActions: ["add_branch"] });
  expect(await screen.findByText("One gap.")).toBeInTheDocument();
});

test("apply shows only for allowed action types and calls onApplySuggestion", async () => {
  pro();
  const ok = { id: "s1", title: "Add seasonality", body: "Sign-ups dip every summer.", action: { type: "add_branch", payload: { text: "Seasonality" } } };
  const other = { id: "s2", title: "Rename the root", body: "Make it specific.", action: { type: "rename_root", payload: {} } };
  api.aiCoach.mockResolvedValue({ reply: "Two ideas.", suggestions: [ok, other] });
  const h = renderFrame({ coachActions: [{ type: "add_branch", label: "Add as a branch" }] });
  await openCoach();
  await userEvent.click(screen.getByRole("button", { name: "Check my work" }));
  const first = (await screen.findByText("Add seasonality")).closest("article");
  const second = screen.getByText("Rename the root").closest("article");
  expect(within(second).queryByRole("button", { name: "Add as a branch" })).not.toBeInTheDocument();
  await userEvent.click(within(first).getByRole("button", { name: "Add as a branch" }));
  expect(h.onApplySuggestion).toHaveBeenCalledWith(ok);
  expect(screen.queryByText("Add seasonality")).not.toBeInTheDocument();
  await userEvent.click(within(second).getByRole("button", { name: "Dismiss" }));
  expect(screen.queryByText("Rename the root")).not.toBeInTheDocument();
});

test("asking the coach sends the question with the document", async () => {
  pro();
  api.aiCoach.mockResolvedValue({ text: "Start with traffic.", reply: "Start with traffic.", suggestions: [] });
  renderFrame();
  await openCoach();
  await userEvent.type(screen.getByRole("textbox", { name: "Ask the coach" }), "Where do I start?{Enter}");
  expect(api.aiCoach).toHaveBeenCalledWith(expect.objectContaining({ tool: "issue_tree", message: "Where do I start?", data, history: [] }));
  expect(await screen.findByText("Start with traffic.")).toBeInTheDocument();
});

test("a 402 from the coach shows the upgrade note", async () => {
  pro();
  api.aiCoach.mockRejectedValue(Object.assign(new Error("quota"), { status: 402, body: { code: "AI_QUOTA" } }));
  renderFrame();
  await openCoach();
  await userEvent.click(screen.getByRole("button", { name: "Check my work" }));
  expect(await screen.findByText(/used this month's AI-assist allowance/)).toBeInTheDocument();
});

test("pro can turn the work into a pitch from the export menu", async () => {
  pro();
  api.aiNarrative.mockResolvedValue({ text: "Sign-ups fell because…" });
  renderFrame();
  await userEvent.click(screen.getByRole("button", { name: "Export" }));
  await userEvent.click(screen.getByRole("menuitem", { name: "Turn into a pitch" }));
  expect(api.aiNarrative).toHaveBeenCalledWith({ tool: "issue_tree", documentData: data, title: "Sign-ups tree" });
  expect(await screen.findByText("Sign-ups fell because…")).toBeInTheDocument();
});

test("download PDF prints the page", async () => {
  renderFrame();
  await userEvent.click(screen.getByRole("button", { name: "Export" }));
  await userEvent.click(screen.getByRole("menuitem", { name: "Download PDF" }));
  expect(window.print).toHaveBeenCalled();
});

test("present mode shows the work read-only and Escape closes it", async () => {
  renderFrame();
  await userEvent.click(screen.getByRole("button", { name: "Present" }));
  const dialog = screen.getByRole("dialog", { name: "Sign-ups tree" });
  expect(within(dialog).getByRole("textbox", { name: "Node text", hidden: true }).closest("[inert]")).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog", { name: "Sign-ups tree" })).not.toBeInTheDocument();
});

test("the guide and coach panel can be hidden and shown again", async () => {
  renderFrame();
  await userEvent.click(screen.getByRole("button", { name: "Hide guide and coach" }));
  expect(screen.queryByRole("tab", { name: "Guide" })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Show guide and coach" }));
  expect(screen.getByRole("tab", { name: "Guide" })).toBeInTheDocument();
});

test("check my work sends each action's payload shape", async () => {
  pro();
  api.aiCoach.mockResolvedValue({ reply: "One gap.", suggestions: [] });
  renderFrame({ coachActions: [{ type: "add_branch", label: "Add as a branch", payload: '{"text": "the branch"}' }] });
  await openCoach();
  await userEvent.click(screen.getByRole("button", { name: "Check my work" }));
  expect(api.aiCoach).toHaveBeenCalledWith(expect.objectContaining({ allowedActions: [{ type: "add_branch", payload: '{"text": "the branch"}' }] }));
});

test("a suggestion that can't be applied stays and says so", async () => {
  pro();
  const s = { id: "s1", title: "Add seasonality", body: "Sign-ups dip every summer.", action: { type: "add_branch", payload: {} } };
  api.aiCoach.mockResolvedValue({ reply: "One idea.", suggestions: [s] });
  const h = renderFrame({ coachActions: [{ type: "add_branch", label: "Add as a branch" }] });
  h.onApplySuggestion.mockReturnValue(false);
  await openCoach();
  await userEvent.click(screen.getByRole("button", { name: "Check my work" }));
  const card = (await screen.findByText("Add seasonality")).closest("article");
  await userEvent.click(within(card).getByRole("button", { name: "Add as a branch" }));
  expect(screen.getByText("Add seasonality")).toBeInTheDocument();
  expect(within(card).getByText(/couldn't be added automatically/i)).toBeInTheDocument();
});

test("a framework based on someone's work credits them under the work area", () => {
  renderFrame({ tool: "lean_canvas" });
  const credit = document.querySelector("[data-work-area] [data-credit]"); // in the work area, so it prints
  expect(credit).toHaveTextContent("Lean Canvas by Ash Maurya, adapted from the Business Model Canvas by Strategyzer.com. This is our own version of it, shared under the same licence, CC BY-SA 3.0. What you write in it is yours.");
  expect(within(credit).getByRole("link", { name: "Ash Maurya" })).toHaveAttribute("href", "https://leanspark.ai/leancanvas");
  expect(within(credit).getByRole("link", { name: "Strategyzer.com" })).toHaveAttribute("href", "https://www.strategyzer.com");
  expect(within(credit).getByRole("link", { name: "CC BY-SA 3.0" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/3.0/");
});

test("the credit stays on screen when presenting", async () => {
  renderFrame({ tool: "market_gap" });
  await userEvent.click(screen.getByRole("button", { name: "Present" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Inspired by W. Chan Kim and Renée Mauborgne's work on value curves. Principle Pitch isn't affiliated with or endorsed by them.");
});

test("other frameworks show no credit", () => {
  renderFrame({ tool: "issue_tree" });
  expect(document.querySelector("[data-credit]")).toBeNull();
});
