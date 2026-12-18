import { screen, fireEvent, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/cynefin_framework";
import CynefinFramework from "./CynefinFramework";

const open = (fixture, planName) => renderFrameworkPage(CynefinFramework, { route: "cynefin-framework", type: "cynefin_framework", fixture, planName });
const wait = () => new Promise((r) => setTimeout(r, 650));

standardPageTests({
  Page: CynefinFramework,
  route: "cynefin-framework",
  type: "cynefin_framework",
  full,
  edit: {
    name: "moving situation 2 to Chaotic",
    run: async (s) => fireEvent.change(s.getByLabelText("Domain, Moving the booking database to the new cluster"), { target: { value: "chaotic" } }),
    paths: ["situations.1.domain"],
    expect: (saved) => expect(saved.situations[1].domain).toBe("chaotic"),
  },
});

test("leads with the default mode", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Your default mode" });
  expect(answer).toHaveTextContent("Complicated");
  expect(answer).toHaveTextContent("Sense, analyse, respond");
});

test("a moved situation shows in its new domain", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Domain, Moving the booking database to the new cluster"), { target: { value: "chaotic" } });
  expect(within(screen.getByRole("region", { name: "Chaotic" })).getByDisplayValue("Moving the booking database to the new cluster")).toBeInTheDocument();
});

test("an unknown domain shows under Not sorted yet", async () => {
  open({ situations: [{ id: "x", text: "Merger rumours", domain: "disorder" }] });
  await frameReady();
  expect(within(screen.getByRole("region", { name: "Not sorted yet" })).getByDisplayValue("Merger rumours")).toBeInTheDocument();
  await wait();
  expectNoSaveOnOpen();
});

test("removing the second of two identical situations keeps the first", async () => {
  const twins = { situations: [{ id: "a", text: "Pricing call", domain: "complex" }, { id: "b", text: "Pricing call", domain: "complex" }] };
  open(twins);
  await frameReady();
  fireEvent.click(screen.getAllByRole("button", { name: "Remove Pricing call" })[1]);
  await wait();
  expect(lastSavedData().situations).toEqual([twins.situations[0]]);
});

test("a blank situation isn't added", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add situation" }));
  await wait();
  expectNoSaveOnOpen();
});

test("the coach adds a situation to a known domain only", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_situation", payload: { text: "Pilot an AI receptionist", domain: "complex" } }, "Add this situation");
  expect(lastSavedData().situations.at(-1)).toMatchObject({ text: "Pilot an AI receptionist", domain: "complex" });
});
