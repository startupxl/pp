import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen, mockApi } from "../test/pageKit";
import { full } from "../fixtures/user_persona";
import UserPersona from "./UserPersona";

const open = (fixture, planName) => renderFrameworkPage(UserPersona, { route: "user-persona", type: "user_persona", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: UserPersona,
  route: "user-persona",
  type: "user_persona",
  full,
  edit: {
    name: "editing the location",
    run: async (s) => fireEvent.change(s.getByLabelText("Location"), { target: { value: "Mumbai, India" } }),
    paths: ["location"],
    expect: (saved) => expect(saved.location).toBe("Mumbai, India"),
  },
});

test("leads with how complete the persona is", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Persona complete" });
  expect(answer).toHaveTextContent("89%");
  expect(answer).toHaveTextContent("Ready to share.");
});

test("an empty persona lists what's missing", async () => {
  open({});
  await frameReady();
  expect(screen.getByRole("region", { name: "Persona complete" })).toHaveTextContent("Still missing: name, role, key concern, quote, motivations, a day in the life, pain points.");
});

test("each pain point gets a way to win them", async () => {
  open(full);
  await frameReady();
  const win = screen.getByRole("list", { name: "How to win them" });
  expect(win).toHaveTextContent("Worried patients won't use an app");
  expect(win).toHaveTextContent("De-risk with proof: case studies, guarantees or a low-commitment trial.");
});

test("removing pain 2 of two identical ones keeps the first", async () => {
  open({ ...full, painPoints: ["Too slow", "Too slow", "Pricey"] });
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Remove Pain points 2" }));
  await wait();
  expect(lastSavedData().painPoints).toEqual(["Too slow", "Pricey"]);
});

test("a day-in-the-life entry can be edited", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("What happens, moment 2"), { target: { value: "Texts the waitlist" } });
  await wait();
  expect(lastSavedData().dayInLife[1]).toEqual({ id: "d2", time: "13:00", activity: "Texts the waitlist" });
});

test("a non-string pain point doesn't break the page", async () => {
  open({ painPoints: [42, null] });
  await frameReady();
  expect(document.body.textContent).not.toMatch(/NaN|undefined|null/);
});

test("the coach adds a pain point and a motivation", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_pain", payload: { text: "Hates double data entry" } }, "Add as a pain point");
  expect(lastSavedData().painPoints.at(-1)).toBe("Hates double data entry");
});

test("the coach adds a motivation", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_motivation", payload: { title: "Grow", description: "Open a second clinic" } }, "Add as a motivation");
  expect(lastSavedData().motivations.at(-1)).toMatchObject({ title: "Grow", description: "Open a second clinic" });
});

test("the coach adds after a pain point stored as plain text", async () => {
  open({ ...full, painPoints: "No-shows" }, "pro");
  await frameReady();
  await applyCoach({ type: "add_pain", payload: { text: "Hates double data entry" } }, "Add as a pain point");
  expect(lastSavedData().painPoints).toEqual(["No-shows", "Hates double data entry"]);
});
