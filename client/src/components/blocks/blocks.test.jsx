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
