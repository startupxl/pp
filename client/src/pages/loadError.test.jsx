import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));
import { renderFrameworkPage, frameReady, mockApi, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/burn_rate";
import BurnRate from "./BurnRate";

const sources = import.meta.glob(["./*.jsx", "!./*.test.jsx"], { query: "?raw", import: "default", eager: true });

test("a document that fails to load can be tried again, then opens", async () => {
  renderFrameworkPage(BurnRate, { route: "burn-rate", type: "burn_rate", fixture: full, failLoads: [new TypeError("Failed to fetch")] });
  fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
  await frameReady();
  expect(mockApi.getDocument).toHaveBeenCalledTimes(2);
  expectNoSaveOnOpen();
});

test("every framework page passes the load error and Try again to the placeholder", () => {
  const using = Object.entries(sources).filter(([, text]) => text.includes("<FramePlaceholder"));
  expect(using.length).toBeGreaterThan(70);
  const missing = using.filter(([, text]) => !/<FramePlaceholder [^>]*error=\{error\} onRetry=\{reload\}/.test(text) || !/\{[^}]*\berror, reload\b[^}]*\} =\s+useFrameworkDoc\(/.test(text));
  expect(missing.map(([path]) => path)).toEqual([]);
});
