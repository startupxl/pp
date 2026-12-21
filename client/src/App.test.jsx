import { render, screen } from "@testing-library/react";
import { test, expect, vi } from "vitest";
import App from "./App";

vi.mock("./AuthContext", () => ({ useAuth: () => ({ user: null, loading: false, login: vi.fn(), loginWithGoogle: vi.fn(), signup: vi.fn() }) }));
vi.mock("./firebase", () => ({ auth: {} }));

const open = (path) => {
  window.history.replaceState(null, "", path);
  render(<App />);
};

test("/login, the address the website links to, opens sign in", async () => {
  open("/login");
  expect(await screen.findByRole("heading", { name: "Sign in to Principle Pitch" })).toBeInTheDocument();
  expect(window.location.pathname).toBe("/signin");
});

test("an address that doesn't exist says so and links home, not a blank page", async () => {
  open("/framworks/swot");
  expect(await screen.findByRole("heading", { name: "There's no page at this address" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Go to Home" })).toHaveAttribute("href", "/");
});
