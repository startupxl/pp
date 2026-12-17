import { screen, fireEvent, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, expectOriginalFieldsKept } from "../test/pageKit";
import { full } from "../fixtures/performance_review";
import PerformanceReview from "./PerformanceReview";

const open = (fixture) => renderFrameworkPage(PerformanceReview, { route: "performance-review", type: "performance_review", fixture });
const settle = () => new Promise((r) => setTimeout(r, 650));

standardPageTests({
  Page: PerformanceReview,
  route: "performance-review",
  type: "performance_review",
  full,
  edit: {
    name: "rating the third competency 5",
    run: async (s) => fireEvent.click(within(s.getByRole("radiogroup", { name: "Rating, Strategy" })).getByRole("radio", { name: "5 of 5" })),
    paths: ["competencies.2.rating"],
    expect: (saved) => expect(saved.competencies[2].rating).toBe(5),
  },
});

test("leads with the overall tier, not an AI label", async () => {
  open(full);
  await frameReady();
  // ratings 5, 4, 3, 4 → 4.0
  const answer = screen.getByRole("region", { name: "Overall" });
  expect(answer).toHaveTextContent("Exceeds expectations");
  expect(answer).toHaveTextContent("4 / 5");
  expect(answer).toHaveTextContent("OKR progress is tracking at 60%");
  expect(screen.queryByText(/AI Insight/i)).toBeNull();
});

test("editing manager notes keeps every other field", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByRole("textbox", { name: "Manager notes" }), { target: { value: "Ready now." } });
  await settle();
  expect(lastSavedData().managerNotes).toBe("Ready now.");
  expectOriginalFieldsKept(full, lastSavedData(), ["managerNotes"]);
});

test("steps are About, Ratings, Goals and Summary", async () => {
  open(full);
  await frameReady();
  for (const s of ["About", "Ratings", "Goals", "Summary"]) expect(screen.getAllByRole("button", { name: new RegExp(s) }).length).toBeGreaterThan(0);
});
