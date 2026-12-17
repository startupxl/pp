import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, expectOriginalFieldsKept } from "../test/pageKit";
import { full } from "../fixtures/hypothesis";
import Hypothesis from "./Hypothesis";

const open = (fixture) => renderFrameworkPage(Hypothesis, { route: "hypothesis", type: "hypothesis", fixture });

standardPageTests({
  Page: Hypothesis,
  route: "hypothesis",
  type: "hypothesis",
  full,
  edit: {
    name: "deciding the hypothesis is validated",
    run: async (s) => fireEvent.click(s.getByRole("radio", { name: "Validated" })),
    paths: ["stage"],
    expect: (saved) => expect(saved.stage).toBe("validated"),
  },
});

test("leads with the hypothesis, its stage and confidence", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Your hypothesis" });
  expect(answer).toHaveTextContent("2-meal plan at £24 a week");
  expect(answer).toHaveTextContent("In validation");
  expect(answer).toHaveTextContent("61");
});

test("marking an assumption validated saves only that assumption", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Validated: Two meals a week is enough to feel worth it" }));
  await act(() => new Promise((r) => setTimeout(r, 650)));
  const saved = lastSavedData();
  expect(saved.assumptions[1].validated).toBe(true);
  expectOriginalFieldsKept(full, saved, ["assumptions.1.validated"]);
});
