import { render, screen, fireEvent, within } from "@testing-library/react";
import { test, expect, vi } from "vitest";
import { AnswerCard, ItemList, PlotGrid, NumberField, EmptyHint } from "./index";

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
