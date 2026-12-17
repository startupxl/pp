import { render, screen } from "@testing-library/react";
import { test, expect } from "vitest";

test("the test harness renders React", () => {
  render(<p>ok</p>);
  expect(screen.getByText("ok")).toBeInTheDocument();
});
