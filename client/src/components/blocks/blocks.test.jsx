import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";
import { AnswerCard, ItemList, PlotGrid, NumberField, EmptyHint, Stat } from "./index";

const fields = [{ key: "text", label: "Point", type: "text" }];

test("ItemList edits by position when ids repeat", () => {
  const onChange = vi.fn();
  render(<ItemList label="Points" items={[{ id: "a", text: "one" }, { id: "a", text: "two" }]} fields={fields} onChange={onChange} addLabel="Add a point" />);
  const boxes = within(screen.getByRole("list", { name: "Points" })).getAllByRole("textbox", { name: /Point/ });
  fireEvent.change(boxes[1], { target: { value: "TWO" } });
  expect(onChange).toHaveBeenLastCalledWith([{ id: "a", text: "one" }, { id: "a", text: "TWO" }]);
});

test("ItemList adding to a list without ids adds no id", () => {
  const onChange = vi.fn();
  render(<ItemList label="Points" items={[{ text: "x" }]} fields={fields} onChange={onChange} addLabel="Add a point" />);
  fireEvent.click(screen.getByRole("button", { name: "Add a point" }));
  const added = onChange.mock.calls.at(-1)[0].at(-1);
  expect(added).toEqual({ text: "" });
});

test("ItemList adding to a list with ids gives the new item an id", () => {
  const onChange = vi.fn();
  render(<ItemList label="Points" items={[{ id: "p1", text: "x" }]} fields={fields} onChange={onChange} addLabel="Add a point" idPrefix="p" />);
  fireEvent.click(screen.getByRole("button", { name: "Add a point" }));
  expect(onChange.mock.calls.at(-1)[0].at(-1)).toMatchObject({ id: expect.stringMatching(/^p/), text: "" });
});

test("ItemList removes by position and shows the empty hint when empty", () => {
  const onChange = vi.fn();
  const { rerender } = render(<ItemList label="Points" items={[{ text: "a" }, { text: "b" }]} fields={fields} onChange={onChange} addLabel="Add" empty="Write the first point." />);
  fireEvent.click(screen.getAllByRole("button", { name: /Remove/ })[0]);
  expect(onChange).toHaveBeenLastCalledWith([{ text: "b" }]);
  rerender(<ItemList label="Points" items={[]} fields={fields} onChange={onChange} addLabel="Add" empty="Write the first point." />);
  expect(screen.getByText("Write the first point.")).toBeInTheDocument();
});

test("PlotGrid arrow keys move the focused item and report the new position", () => {
  const onMove = vi.fn();
  render(<PlotGrid label="Map" items={[{ name: "CEO", x: 50, y: 50 }]} itemLabel={(i) => i.name} onMove={onMove} xLabel="Interest" yLabel="Power" />);
  const dot = screen.getByRole("button", { name: /CEO/ });
  fireEvent.keyDown(dot, { key: "ArrowRight" });
  expect(onMove).toHaveBeenLastCalledWith(0, { x: 55, y: 50 });
  fireEvent.keyDown(dot, { key: "ArrowUp", shiftKey: true });
  expect(onMove).toHaveBeenLastCalledWith(0, { x: 50, y: 70 });
});

test("PlotGrid clamps at 0 and 100", () => {
  const onMove = vi.fn();
  render(<PlotGrid label="Map" items={[{ name: "A", x: 98, y: 2 }]} itemLabel={(i) => i.name} onMove={onMove} xLabel="X" yLabel="Y" />);
  const dot = screen.getByRole("button", { name: /A/ });
  fireEvent.keyDown(dot, { key: "ArrowRight" });
  expect(onMove).toHaveBeenLastCalledWith(0, { x: 100, y: 2 });
  fireEvent.keyDown(dot, { key: "ArrowDown" });
  expect(onMove).toHaveBeenLastCalledWith(0, { x: 98, y: 0 });
});

test("NumberField keeps a stored string a string", () => {
  const onChange = vi.fn();
  render(<NumberField label="Risk per hour" value="" keepString onChange={onChange} />);
  fireEvent.change(screen.getByRole("spinbutton", { name: "Risk per hour" }), { target: { value: "120" } });
  expect(onChange).toHaveBeenLastCalledWith("120");
});

test("NumberField gives numbers for numeric fields", () => {
  const onChange = vi.fn();
  render(<NumberField label="Cash" value={5} onChange={onChange} />);
  fireEvent.change(screen.getByRole("spinbutton", { name: "Cash" }), { target: { value: "12" } });
  expect(onChange).toHaveBeenLastCalledWith(12);
});

test("AnswerCard is a named section with its value", () => {
  render(<AnswerCard label="Runway" value="14.2" unit="months" sub="Runs out in Feb 2028" />);
  const card = screen.getByRole("region", { name: "Runway" });
  expect(card).toHaveTextContent("14.2");
  expect(card).toHaveTextContent("Runs out in Feb 2028");
});

test("EmptyHint gives an example", () => {
  render(<EmptyHint example="Our pricing page">Write what you'd change.</EmptyHint>);
  expect(screen.getByText(/Write what you'd change\./)).toHaveTextContent("For example: Our pricing page");
});

test("ProgressField reports a number from the slider", async () => {
  const { ProgressField } = await import("./index");
  const onChange = vi.fn();
  render(<ProgressField label="Progress, Signups" value={40} onChange={onChange} />);
  const slider = screen.getByRole("slider", { name: "Progress, Signups" });
  fireEvent.change(slider, { target: { value: "65" } });
  expect(onChange).toHaveBeenLastCalledWith(65);
  expect(screen.getByText("40%")).toBeInTheDocument();
});

test("ProgressField keeps a stored string a string", async () => {
  const { ProgressField } = await import("./index");
  const onChange = vi.fn();
  render(<ProgressField label="Progress" value="40" onChange={onChange} />);
  fireEvent.change(screen.getByRole("slider", { name: "Progress" }), { target: { value: "50" } });
  expect(onChange).toHaveBeenLastCalledWith("50");
});

test("RatingField arrow keys change the rating and clicks set it", async () => {
  const { RatingField } = await import("./index");
  const onChange = vi.fn();
  render(<RatingField label="Rating, Execution" value={3} onChange={onChange} />);
  const group = screen.getByRole("radiogroup", { name: "Rating, Execution" });
  const checked = within(group).getByRole("radio", { checked: true });
  expect(checked).toHaveAccessibleName("3 of 5");
  fireEvent.keyDown(checked, { key: "ArrowRight" });
  expect(onChange).toHaveBeenLastCalledWith(4);
  fireEvent.click(within(group).getByRole("radio", { name: "1 of 5" }));
  expect(onChange).toHaveBeenLastCalledWith(1);
});

test("ChoiceCell shows the short code and reports the value", async () => {
  const { ChoiceCell } = await import("./index");
  const onChange = vi.fn();
  const options = [
    { value: "R", short: "R", long: "Responsible" },
    { value: "A", short: "A", long: "Accountable" },
    { value: "", short: "—", long: "No role" },
  ];
  const { rerender } = render(<ChoiceCell label="Ana's role in Launch" value="R" options={options} onChange={onChange} />);
  const select = screen.getByRole("combobox", { name: "Ana's role in Launch" });
  expect(screen.getByText("R", { selector: "[aria-hidden]" })).toBeInTheDocument();
  fireEvent.change(select, { target: { value: "A" } });
  expect(onChange).toHaveBeenLastCalledWith("A");
  rerender(<ChoiceCell label="Ana's role in Launch" value="" options={options} onChange={onChange} />);
  expect(screen.getByText("—", { selector: "[aria-hidden]" })).toBeInTheDocument();
});

test("RatingField arrow keys move focus to the newly checked star", async () => {
  const { RatingField } = await import("./index");
  const { useState } = await import("react");
  function Host() {
    const [v, setV] = useState(3);
    return <RatingField label="Rating, Culture" value={v} onChange={setV} />;
  }
  render(<Host />);
  const three = screen.getByRole("radio", { name: "3 of 5" });
  three.focus();
  fireEvent.keyDown(three, { key: "ArrowRight" });
  const four = screen.getByRole("radio", { name: "4 of 5" });
  expect(four).toHaveAttribute("aria-checked", "true");
  expect(document.activeElement).toBe(four);
});

import { BeatField, StoryPreview, CheckList, ProgressField as ProgressField3 } from "./index";
import { act } from "@testing-library/react";

test("BeatField names the textarea by its label", () => {
  const onChange = vi.fn();
  render(<BeatField letter="S" label="Situation" hint="Set the scene." value="" onChange={onChange} />);
  const box = screen.getByLabelText("Situation");
  expect(box.tagName).toBe("TEXTAREA");
  expect(screen.getByText("Set the scene.")).toBeInTheDocument();
  fireEvent.change(box, { target: { value: "We were late" } });
  expect(onChange).toHaveBeenLastCalledWith("We were late");
});

test("StoryPreview copies the text", async () => {
  const writeText = vi.fn(() => Promise.resolve());
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  const { rerender } = render(<StoryPreview label="Your story" text="A. B." empty="Nothing yet." />);
  expect(screen.getByRole("region", { name: "Your story" })).toHaveTextContent("A. B.");
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy" })));
  expect(writeText).toHaveBeenCalledWith("A. B.");
  expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
  rerender(<StoryPreview label="Your story" text="  " empty="Nothing yet." />);
  expect(screen.getByText("Nothing yet.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Cop/ })).toBeNull();
});

test("CheckList shows pass and fail in words", () => {
  render(
    <CheckList
      label="Logic check"
      items={[
        { label: "Mutually exclusive", pass: true },
        { label: "Collectively exhaustive", pass: false, failText: "1 gap" },
        { label: "Every argument has evidence", pass: false, hint: "Add one line each." },
      ]}
    />
  );
  const list = screen.getByRole("list", { name: "Logic check" });
  const rows = within(list).getAllByRole("listitem");
  expect(rows[0]).toHaveTextContent("Passed");
  expect(rows[1]).toHaveTextContent("1 gap");
  expect(rows[2]).toHaveTextContent("Not yet");
  expect(rows[2]).toHaveTextContent("Add one line each.");
});

test("ProgressField takes a step and suffix", () => {
  render(<ProgressField3 label="Clarity score" value={73} onChange={() => {}} step={1} suffix="" />);
  const range = screen.getByRole("slider", { name: "Clarity score" });
  expect(range).toHaveAttribute("step", "1");
  expect(screen.getByText("73")).toBeInTheDocument();
});

import { LineField } from "./index";

test("LineField is one line of text that grows, with no newlines", () => {
  const onChange = vi.fn();
  render(<LineField label="Evidence 1.1" value="a" onChange={onChange} />);
  const box = screen.getByLabelText("Evidence 1.1");
  expect(box.tagName).toBe("TEXTAREA");
  fireEvent.change(box, { target: { value: "two\nlines" } });
  expect(onChange).toHaveBeenLastCalledWith("two lines");
});

test("LineField sizes itself to its text where the browser can't", () => {
  const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollHeight");
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => 64 });
  const supports = vi.spyOn(CSS, "supports").mockReturnValue(false);
  try {
    render(<LineField label="Evidence 9.9" value="a long line" onChange={() => {}} />);
    expect(screen.getByRole("textbox", { name: "Evidence 9.9" }).style.height).toBe("64px");
  } finally {
    supports.mockRestore();
    if (desc) Object.defineProperty(HTMLElement.prototype, "scrollHeight", desc);
    else delete HTMLElement.prototype.scrollHeight;
  }
});

import { StringList, CheckItems, Bar, SelectField } from "./index";

test("StringList edits plain strings by position", () => {
  const onChange = vi.fn();
  render(<StringList label="Says" items={["Loves it", "Loves it"]} onChange={onChange} />);
  expect(screen.getByRole("list", { name: "Says" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove Says 2" }));
  expect(onChange).toHaveBeenLastCalledWith(["Loves it"]);
  fireEvent.change(screen.getByLabelText("Says 1"), { target: { value: "Hates it" } });
  expect(onChange).toHaveBeenLastCalledWith(["Hates it", "Loves it"]);
});

test("StringList adds on submit and ignores blanks", () => {
  const onChange = vi.fn();
  render(<StringList label="Pains" items={[]} onChange={onChange} />);
  const box = screen.getByLabelText("New pains");
  fireEvent.click(screen.getByRole("button", { name: "Add to Pains" }));
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.change(box, { target: { value: "  Hates waiting " } });
  fireEvent.submit(box.closest("form"));
  expect(onChange).toHaveBeenLastCalledWith(["Hates waiting"]);
});

test("StringList shows odd stored items without crashing", () => {
  render(<StringList label="Jobs" items={[null, 3]} onChange={() => {}} />);
  expect(screen.getByLabelText("Jobs 2")).toHaveValue("3");
});

const checks = [
  { id: "a", label: "One", done: false },
  { id: "b", label: "Two", note: "keep me", done: false },
  { id: "c", label: "Three", done: true },
];

test("CheckItems toggles one item and keeps its other fields", () => {
  const onChange = vi.fn();
  render(<CheckItems label="Controls" items={checks} onChange={onChange} hintKey="note" />);
  expect(screen.getByText("keep me")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Two" }));
  const next = onChange.mock.calls.at(-1)[0];
  expect(next[1]).toEqual({ id: "b", label: "Two", note: "keep me", done: true });
  expect(next[0]).toBe(checks[0]);
  expect(next[2]).toBe(checks[2]);
});

test("CheckItems renames, removes and adds by position", () => {
  const onChange = vi.fn();
  render(<CheckItems label="Tasks" items={checks} onChange={onChange} idPrefix="t" />);
  fireEvent.change(screen.getByLabelText("Tasks 3"), { target: { value: "Three!" } });
  expect(onChange.mock.calls.at(-1)[0][2]).toEqual({ id: "c", label: "Three!", done: true });
  fireEvent.click(screen.getByRole("button", { name: "Remove Tasks 1" }));
  expect(onChange.mock.calls.at(-1)[0].map((c) => c.id)).toEqual(["b", "c"]);
  fireEvent.change(screen.getByLabelText("New tasks"), { target: { value: "Four" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to Tasks" }));
  const added = onChange.mock.calls.at(-1)[0].at(-1);
  expect(added).toMatchObject({ label: "Four", done: false });
  expect(added.id).toMatch(/^t\d+/);
});

test("CheckItems names a blank item by its position", () => {
  render(<CheckItems label="Tasks" items={[{ label: "", done: false }]} onChange={() => {}} />);
  expect(screen.getByRole("checkbox", { name: "Tasks 1" })).toBeInTheDocument();
});

test("Bar clamps its width", () => {
  const { container, rerender } = render(<Bar value={150} />);
  expect(container.querySelector("[data-bar-fill]").style.width).toBe("100%");
  rerender(<Bar value={-5} />);
  expect(container.querySelector("[data-bar-fill]").style.width).toBe("0%");
  rerender(<Bar value={30} max={60} />);
  expect(container.querySelector("[data-bar-fill]").style.width).toBe("50%");
});

test("ItemList with an itemLabel names fields and remove buttons by position, so repeated names stay unique", () => {
  const onChange = vi.fn();
  const fields = [{ key: "name", label: "Name" }, { key: "org", label: "Organisation" }];
  render(<ItemList label="Log" itemLabel="log entry" nameKey="name" items={[{ name: "Sarah" }, { name: "Sarah" }]} fields={fields} onChange={onChange} />);
  expect(screen.getByLabelText("Organisation, log entry 2")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove log entry 2" }));
  expect(onChange).toHaveBeenCalledWith([{ name: "Sarah" }]);
});

test("ItemList select shows a stored value outside its options, and a blank as Choose", () => {
  const fields = [{ key: "type", label: "Type", type: "select", options: [{ value: "PDF", label: "PDF" }] }];
  render(<ItemList label="Docs" itemLabel="doc" items={[{ type: "video" }, {}]} fields={fields} onChange={vi.fn()} />);
  expect(screen.getByLabelText("Type, doc 1")).toHaveValue("video");
  expect(screen.getByLabelText("Type, doc 2")).toHaveValue("");
  expect(within(screen.getByLabelText("Type, doc 2")).getByRole("option", { name: "Choose" })).toBeInTheDocument();
});

test("StringList shows a note stored as plain text and adds after it instead of replacing it", () => {
  const onChange = vi.fn();
  render(<StringList label="Says" items="Too busy to call back" onChange={onChange} />);
  expect(screen.getByLabelText("Says 1")).toHaveValue("Too busy to call back");
  fireEvent.change(screen.getByLabelText("New says"), { target: { value: "Hates voicemail" } });
  fireEvent.click(screen.getByRole("button", { name: "Add to Says" }));
  expect(onChange).toHaveBeenCalledWith(["Too busy to call back", "Hates voicemail"]);
});

test("ItemList blank prop sets the new row's values", () => {
  const onChange = vi.fn();
  const options = ["Hot", "Warm", "Cold"].map((v) => ({ value: v, label: v }));
  render(<ItemList label="Leads" items={[]} onChange={onChange} fields={[{ key: "name", label: "Name", type: "text" }, { key: "status", label: "Status", type: "select", options }]} blank={{ status: "Warm" }} addLabel="Add lead" />);
  fireEvent.click(screen.getByRole("button", { name: "Add lead" }));
  expect(onChange).toHaveBeenCalledWith([{ name: "", status: "Warm" }]);
});

test("SelectField shows a stored value outside its options, a blank as Choose, and reports the pick", () => {
  const onChange = vi.fn();
  const options = [{ value: "a", label: "Option A" }];
  const { rerender } = render(<SelectField label="Stage" value="won" options={options} onChange={onChange} />);
  expect(screen.getByLabelText("Stage")).toHaveValue("won");
  fireEvent.change(screen.getByLabelText("Stage"), { target: { value: "a" } });
  expect(onChange).toHaveBeenCalledWith("a");
  rerender(<SelectField label="Stage" value={undefined} options={options} onChange={onChange} />);
  expect(screen.getByRole("option", { name: "Choose" }).selected).toBe(true);
});

test("ItemList date field is a date picker, but shows a stored date it can't read as text", () => {
  const onChange = vi.fn();
  render(<ItemList label="Pieces" itemLabel="piece" items={[{ date: "2026-01-05" }, { date: "mid January" }, {}, { date: "2026-02-31" }]} onChange={onChange} fields={[{ key: "date", label: "Date", type: "date" }]} />);
  expect(screen.getByLabelText("Date, piece 1")).toHaveAttribute("type", "date");
  expect(screen.getByLabelText("Date, piece 2")).toHaveValue("mid January");
  expect(screen.getByLabelText("Date, piece 4")).toHaveValue("2026-02-31");
  expect(screen.getByLabelText("Date, piece 3")).toHaveAttribute("type", "date");
  fireEvent.change(screen.getByLabelText("Date, piece 1"), { target: { value: "2026-01-09" } });
  expect(onChange.mock.calls[0][0][0]).toEqual({ date: "2026-01-09" });
});

test("NumberField shows stored text it can't put in the box, until the person types a number", () => {
  const onChange = vi.fn();
  const { rerender } = render(<NumberField label="Value" value="25k" onChange={onChange} />);
  const box = screen.getByLabelText("Value");
  expect(screen.getByText("Saved as: 25k")).toBeInTheDocument();
  expect(box).toHaveAccessibleDescription("Saved as: 25k");
  expect(onChange).not.toHaveBeenCalled();
  box.focus();
  fireEvent.change(box, { target: { value: "2" } });
  rerender(<NumberField label="Value" value="2" onChange={onChange} />);
  expect(screen.queryByText(/Saved as/)).toBeNull();
  expect(screen.getByLabelText("Value")).toBe(box);
  expect(box).toHaveFocus();
});

test("NumberField adds no note for numbers, number text, or nothing", () => {
  render([5, "5", "4.5", "", null, undefined].map((v, i) => <NumberField key={i} label={`N${i}`} value={v} onChange={() => {}} />));
  expect(screen.queryByText(/Saved as/)).toBeNull();
});

test("a Stat's figure uses the figure style unless told otherwise", () => {
  render(<Stat label="A" value="5" />);
  expect(screen.getByText("5")).toHaveClass("mono", "text-[24px]");
});
