import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, expectOriginalFieldsKept } from "../test/pageKit";
import { full } from "../fixtures/first_principles";
import FirstPrinciples from "./FirstPrinciples";

const open = (fixture) => renderFrameworkPage(FirstPrinciples, { route: "first-principles", type: "first_principles", fixture });

standardPageTests({
  Page: FirstPrinciples,
  route: "first-principles",
  type: "first_principles",
  full,
  edit: {
    name: "editing a truth's description",
    run: async (s) => fireEvent.change(s.getByRole("textbox", { name: "Why it's true, Patients need a time that suits them" }), { target: { value: "70% of calls move a booking." } }),
    paths: ["truths.0.description"],
    expect: (saved) => expect(saved.truths[0]).toMatchObject({ description: "70% of calls move a booking.", derivedFrom: "Booking has to happen during opening hours" }),
  },
});

test("adding an assumption appends id and text", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByRole("textbox", { name: "New assumption" }), { target: { value: "Clinics need a front desk" } });
  fireEvent.click(screen.getByRole("button", { name: "Add assumption" }));
  await act(() => new Promise((r) => setTimeout(r, 650)));
  const saved = lastSavedData();
  expect(saved.assumptions).toHaveLength(3);
  expect(Object.keys(saved.assumptions[2]).sort()).toEqual(["id", "text"]);
  expectOriginalFieldsKept(full, saved, []);
});

test("challenging an assumption turns it into a truth that remembers where it came from", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Challenge: Patients prefer to phone" }));
  await act(() => new Promise((r) => setTimeout(r, 650)));
  const saved = lastSavedData();
  expect(saved.assumptions.map((a) => a.text)).toEqual(["Only staff can see the diary"]);
  expect(saved.truths.at(-1).derivedFrom).toBe("Patients prefer to phone");
});

test("the solution is the answer once it has a title", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "What you'd build from scratch" })).toHaveTextContent("Self-service booking with a live diary");
});
