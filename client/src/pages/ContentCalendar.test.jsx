import { screen, fireEvent, act, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/content_calendar";
import ContentCalendar from "./ContentCalendar";

const open = (fixture, planName) => renderFrameworkPage(ContentCalendar, { route: "content-calendar", type: "content_calendar", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: ContentCalendar,
  route: "content-calendar",
  type: "content_calendar",
  full,
  edit: {
    name: "publishing piece 2",
    run: async (s) => fireEvent.change(s.getByLabelText("Status, piece 2"), { target: { value: "published" } }),
    paths: ["items.1.status"],
    expect: (saved) => expect(saved.items[1].status).toBe("published"),
  },
});

test("leads with the share published and the counts", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Published" });
  expect(answer).toHaveTextContent("20%");
  expect(answer).toHaveTextContent("1 of 5 pieces published. 2 scheduled, 2 in draft.");
  expect(screen.getByText("Most pieces: Blog.")).toBeInTheDocument();
  expect(within(screen.getByRole("list", { name: "Pieces by channel" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Blog2", "Social1", "Email1", "Video1"]);
});

test("an item with an unknown channel is still listed", async () => {
  open({ objectives: [], items: [{ title: "Episode 1", channel: "podcast", status: "review", date: "mid January" }] });
  await frameReady();
  expect(screen.getByLabelText("Channel, piece 1")).toHaveValue("podcast");
  expect(screen.getByLabelText("Status, piece 1")).toHaveValue("review");
  expect(screen.getByLabelText("Date, piece 1")).toHaveValue("mid January");
  expect(screen.queryByText(/Most pieces/)).toBeNull();
  await wait();
  expectNoSaveOnOpen();
});

test("editing objective 1's title keeps every other field", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Title, objective 1"), { target: { value: "Be trusted by founders" } });
  await wait();
  const saved = lastSavedData();
  expect(saved.objectives[0].title).toBe("Be trusted by founders");
  expectOriginalFieldsKept(full, saved, ["objectives.0.title"]);
});

test("a new piece starts as a blog draft with no date", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("button", { name: "Add piece" }));
  await wait();
  expect(lastSavedData().items.at(-1)).toMatchObject({ title: "", channel: "blog", date: "", status: "draft" });
});

test("no pieces asks for the first one", async () => {
  open({ objectives: [], items: [] });
  await frameReady();
  expect(screen.getByRole("region", { name: "Published" })).toHaveTextContent("Add your first piece below.");
});

test("the coach adds a draft piece", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_item", payload: { title: "Year in review", channel: "email", date: "2026-01-30" } }, "Add to the calendar");
  const saved = lastSavedData();
  expect(saved.items.at(-1)).toMatchObject({ title: "Year in review", channel: "email", date: "2026-01-30", status: "draft" });
  expectOriginalFieldsKept(full, saved, []);
});

test("a coach piece for an unknown channel isn't added", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_item", payload: { title: "X", channel: "podcast" } }, "Add to the calendar");
  expectNoSaveOnOpen();
});

test("a coach date that isn't a real day is left blank", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_item", payload: { title: "Year in review", channel: "email", date: "2026-02-31" } }, "Add to the calendar");
  expect(lastSavedData().items.at(-1)).toMatchObject({ title: "Year in review", date: "" });
});
