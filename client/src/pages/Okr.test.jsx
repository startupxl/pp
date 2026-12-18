import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/okr";
import Okr from "./Okr";

const open = (fixture) => renderFrameworkPage(Okr, { route: "okr", type: "okr", fixture });

standardPageTests({
  Page: Okr,
  route: "okr",
  type: "okr",
  full,
  edit: {
    name: "moving one key result's progress",
    run: async (s) => fireEvent.change(s.getByRole("slider", { name: "Progress, No-show rate under 6% across live clinics" }), { target: { value: "45" } }),
    paths: ["keyResults.1.progress"],
    expect: (saved) => expect(saved.keyResults[1].progress).toBe(45),
  },
});

test("leads with average progress, its status and where to focus", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Progress" });
  expect(answer).toHaveTextContent("55%");
  expect(answer).toHaveTextContent("At risk");
  expect(answer).toHaveTextContent(/No-show rate under 6%/);
  expect(screen.queryByText(/AI Strategy Advisor/)).toBeNull();
});

test("an empty objective says what to write, with an example", async () => {
  open({});
  await frameReady();
  expect(screen.getByText(/Write where you want to be/)).toHaveTextContent(/For example/);
});

test("confidence is chosen as a percentage and stored as a fraction", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByRole("combobox", { name: "Confidence, 40 paying clinics by 30 September" }), { target: { value: "0.6" } });
  await new Promise((r) => setTimeout(r, 650));
  const { lastSavedData } = await import("../test/pageKit");
  expect(lastSavedData().keyResults[0].confidence).toBe(0.6);
});

test("a confidence that isn't a number shows no NaN", async () => {
  open({ ...full, keyResults: full.keyResults.map((k, i) => (i === 0 ? { ...k, confidence: "high" } : k)) });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN/);
});
