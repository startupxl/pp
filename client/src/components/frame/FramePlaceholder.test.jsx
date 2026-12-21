import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { test, expect, vi } from "vitest";

vi.mock("../../api", async () => ({ api: (await import("../../test/pageKit")).mockApi }));
vi.mock("../../hooks/usePlan", async () => ({ usePlan: (await import("../../test/pageKit")).mockUsePlan }));
vi.mock("../../AuthContext", async () => ({ useAuth: (await import("../../test/pageKit")).mockUseAuth }));
import { mockApi } from "../../test/pageKit";
import { FramePlaceholder } from "./FramePlaceholder";

const show = (props) => {
  mockApi.listDocuments.mockResolvedValue({ documents: [] });
  mockApi.getSessions.mockResolvedValue({ sessions: [] });
  const ui = (p) => <MemoryRouter><FramePlaceholder tool="burn_rate" {...p} /></MemoryRouter>;
  const { rerender } = render(ui(props));
  return (p) => rerender(ui(p));
};
const missing = Object.assign(new Error("Not found"), { status: 404 });
const offline = new TypeError("Failed to fetch");

test("a missing document says it may have been deleted, with no Retry", () => {
  show({ loading: false, error: missing, onRetry: vi.fn() });
  expect(screen.getByRole("heading", { name: "This document can't be opened" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Go to My work" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});

test.each([["offline", offline], ["a server error", Object.assign(new Error("API error 500: <html>"), { status: 500 })]])("%s offers Try again and never says the document was deleted", (_, error) => {
  const onRetry = vi.fn();
  show({ loading: false, error, onRetry });
  expect(screen.getByRole("heading", { name: "This document didn't load" })).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/deleted|another account|Failed to fetch|API error/);
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test("when trying again fails too, focus is back on Try again", () => {
  const onRetry = vi.fn();
  const rerender = show({ loading: false, error: offline, onRetry });
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  rerender({ loading: true, error: null, onRetry });
  expect(screen.getByText(/^Opening your/)).toBeInTheDocument();
  rerender({ loading: false, error: offline, onRetry });
  expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
});

test("while it loads, the page's shape shows after a moment and the words are for screen readers", () => {
  show({ loading: true });
  expect(screen.getByText(/^Opening your/)).toHaveClass("sr-only");
  const shape = document.querySelector("[data-skeleton]");
  expect(shape).toHaveAttribute("aria-hidden", "true");
  expect(shape.className).toMatch(/300ms/);
});
