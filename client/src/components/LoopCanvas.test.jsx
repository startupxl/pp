import { render, screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";
import LoopCanvas from "./LoopCanvas";

const nodes = [{ id: "a", label: "Customers", kind: "stock", x: 100, y: 100 }];

test("a node can be dragged with touch or pen, not only a mouse", () => {
  const onNodesChange = vi.fn();
  render(<LoopCanvas nodes={nodes} onNodesChange={onNodesChange} edges={[]} onEdgesChange={vi.fn()} />);
  const node = screen.getByRole("button", { name: /^Customers, stock/ });
  fireEvent.pointerDown(node, { pointerId: 1, pointerType: "touch", clientX: 10, clientY: 10 });
  fireEvent.pointerMove(document, { pointerId: 1, pointerType: "touch", clientX: 40, clientY: 30 });
  fireEvent.pointerUp(document, { pointerId: 1, pointerType: "touch" });
  expect(onNodesChange).toHaveBeenLastCalledWith([expect.objectContaining({ id: "a", x: 130, y: 120 })]);
});

test("the canvas tells the browser not to scroll while you drag on it", () => {
  render(<LoopCanvas nodes={nodes} onNodesChange={vi.fn()} edges={[]} onEdgesChange={vi.fn()} />);
  const node = screen.getByRole("button", { name: /^Customers, stock/ });
  expect(node.closest(".touch-none")).not.toBeNull();
});
