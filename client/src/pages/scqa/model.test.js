import { test, expect } from "vitest";
import { storyText, partsWritten, pitchMailto } from "./model";

test("the story joins the written parts in order", () => {
  const d = { situation: "A.", complication: "", question: "C?", answer: "D." };
  expect(storyText(d)).toBe("A. C? D.");
  expect(partsWritten(d)).toBe(3);
});

test("the email link carries the title and the story", () => {
  expect(pitchMailto("Board pitch", { situation: "A & B." })).toBe("mailto:?subject=Board%20pitch&body=A%20%26%20B.");
  expect(pitchMailto("", {})).toBe("mailto:?subject=SCQA%20pitch&body=");
});
