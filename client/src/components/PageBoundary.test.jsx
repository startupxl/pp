import { render, screen, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, } from "react-router-dom";
import { test, expect, vi, beforeEach } from "vitest";
import PageBoundary from "./PageBoundary";
import { page, prefetchPages } from "../lib/page";

beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));

const show = (Page) =>
  render(
    <MemoryRouter initialEntries={["/a"]}>
      <PageBoundary>
        <Routes>
          <Route path="/a" element={<Page />} />
        </Routes>
      </PageBoundary>
    </MemoryRouter>
  );

test("a page downloads when it's opened", async () => {
  const load = vi.fn(async () => ({ default: () => <p>Page a</p> }));
  const Page = page(load);
  expect(load).not.toHaveBeenCalled();
  show(Page);
  expect(await screen.findByText("Page a")).toBeInTheDocument();
});

test("a page that can't be downloaded says so and offers Reload, not a blank screen", async () => {
  show(page(() => Promise.reject(new TypeError("Failed to fetch dynamically imported module"))));
  expect(await screen.findByRole("heading", { name: "This page didn't open" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/Failed to fetch/);
});

test("the other pages download in the background, one at a time, and a failure is left for later", async () => {
  const order = [];
  page(async () => (order.push("x"), { default: () => null }));
  page(async () => {
    order.push("y");
    throw new Error("offline");
  });
  page(async () => (order.push("z"), { default: () => null }));
  await act(() => prefetchPages());
  expect(order.slice(-3)).toEqual(["x", "y", "z"]);
});
