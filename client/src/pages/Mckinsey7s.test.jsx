import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData } from "../test/pageKit";
import { full } from "../fixtures/mckinsey_7s";
import Mckinsey7s from "./Mckinsey7s";

const open = (fixture) => renderFrameworkPage(Mckinsey7s, { route: "mckinsey-7s", type: "mckinsey_7s", fixture });

standardPageTests({
  Page: Mckinsey7s,
  route: "mckinsey-7s",
  type: "mckinsey_7s",
  full,
  edit: {
    name: "marking shared values assessed",
    run: async (s) => {
      fireEvent.click(s.getByRole("button", { name: /^Shared values/ }));
      fireEvent.click(s.getByRole("checkbox", { name: "Assessed" }));
    },
    paths: ["elements.3.complete"],
    expect: (saved) => expect(saved.elements[3].complete).toBe(true),
  },
});

test("leads with how many of the seven are assessed", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Assessed" })).toHaveTextContent("5 of 7");
});

test("editing an element an old document lacks adds it", async () => {
  open({ elements: [] });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: /^Skills/ }));
  fireEvent.change(screen.getByRole("textbox", { name: "How skills work today" }), { target: { value: "Strong design." } });
  await act(() => new Promise((r) => setTimeout(r, 650)));
  expect(lastSavedData().elements).toEqual([{ key: "skills", assessment: "Strong design.", complete: false }]);
});

test("marking the default element assessed keeps the editor on it", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("heading", { name: /^Shared values/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Assessed" }));
  expect(screen.getByRole("heading", { name: /^Shared values/ })).toBeInTheDocument();
});
