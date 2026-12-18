import { has, joinFilled } from "../../lib/text";

export const STEPS = [
  { key: "situation", letter: "S", label: "Situation", hint: "Set the stable, agreed context. What's the world like today?" },
  { key: "complication", letter: "C", label: "Complication", hint: "What changed or went wrong to disrupt that?" },
  { key: "question", letter: "Q", label: "Question", hint: "What question does the complication make your audience ask?" },
  { key: "answer", letter: "A", label: "Answer", hint: "Your recommendation or thesis: the answer to that question." },
];

export const storyText = (data = {}) => joinFilled(STEPS.map((s) => data[s.key]));
export const partsWritten = (data = {}) => STEPS.filter((s) => has(data[s.key])).length;
export const pitchMailto = (title, data) =>
  `mailto:?subject=${encodeURIComponent(title || "SCQA pitch")}&body=${encodeURIComponent(storyText(data))}`;
