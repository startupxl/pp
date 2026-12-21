import { screen, fireEvent, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady, lastSavedData, applyCoach, expectOriginalFieldsKept, expectNoSaveOnOpen } from "../test/pageKit";
import { full } from "../fixtures/social_media_strategy";
import SocialMediaStrategy from "./SocialMediaStrategy";

const open = (fixture, planName) => renderFrameworkPage(SocialMediaStrategy, { route: "social-media-strategy", type: "social_media_strategy", fixture, planName });
const wait = () => act(() => new Promise((r) => setTimeout(r, 650)));

standardPageTests({
  Page: SocialMediaStrategy,
  route: "social-media-strategy",
  type: "social_media_strategy",
  full,
  edit: {
    name: "marking channel 3's audience as mapped",
    run: async (s) => fireEvent.click(s.getByLabelText("Audience mapped, channel 3")),
    paths: ["channels.2.mapped"],
    expect: (saved) => expect(saved.channels[2].mapped).toBe(true),
  },
});

test("leads with readiness and why", async () => {
  open(full);
  await frameReady();
  const answer = screen.getByRole("region", { name: "Readiness" });
  expect(answer).toHaveTextContent("Building momentum");
  expect(answer).toHaveTextContent("2 of 3 channels have a clear audience. 3 content pillars.");
});

test("shows the posting plan in plain numbers and no made-up forecast", async () => {
  open(full);
  await frameReady();
  expect(screen.getByText("About 90 posts a month, 36 of them video.")).toBeInTheDocument();
  expect(screen.getByLabelText("Posts a day")).toHaveValue(3);
  expect(document.body.textContent).not.toMatch(/projected reach|engagement (rate|forecast)/i);
});

test("a community replies value outside Low and High is shown as stored, checks neither and doesn't save", async () => {
  open({ ...full, communityReplies: "medium" });
  await frameReady();
  expect(screen.getByRole("radio", { name: "Low" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "High" })).not.toBeChecked();
  expect(screen.getByText("Saved as medium. Choose Low or High to change it.")).toBeInTheDocument();
  await wait();
  expectNoSaveOnOpen();
});

test("choosing Low replies saves low", async () => {
  open(full);
  await frameReady();
  fireEvent.click(screen.getByRole("radio", { name: "Low" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.communityReplies).toBe("low");
  expectOriginalFieldsKept(full, saved, ["communityReplies"]);
});

test("the voice line follows the slider", async () => {
  open({ ...full, voiceBalance: 30 });
  await frameReady();
  expect(screen.getByText("Polished, professional tone. Good for building enterprise trust.")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Voice, from polished to personal"), { target: { value: "60" } });
  expect(screen.getByText("Personal, story-driven tone. Good for founder-led brands.")).toBeInTheDocument();
});

test("a video share above 100% saves 100", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("Video share"), { target: { value: "400" } });
  await wait();
  expect(lastSavedData().videoRatio).toBe(100);
});

test("adding and removing channels works by position", async () => {
  open(full);
  await frameReady();
  fireEvent.change(screen.getByLabelText("New channel"), { target: { value: "Podcast" } });
  fireEvent.click(screen.getByRole("button", { name: "Add channel" }));
  fireEvent.click(screen.getByRole("button", { name: "Remove channel 1" }));
  await wait();
  const saved = lastSavedData();
  expect(saved.channels.map((c) => c.name)).toEqual(["Instagram", "YouTube", "Podcast"]);
  expect(saved.channels.at(-1)).toMatchObject({ purpose: "", audience: "", mapped: false });
});

test("odd values render: blank rhythm, no channels, no pillars", async () => {
  open({ channels: null, pillars: null, postingFrequency: "", videoRatio: "", voiceBalance: "", communityReplies: null });
  await frameReady();
  expect(screen.getByText("Set how often you'll post to see the monthly plan.")).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity|\[object/);
});

test("the coach adds a pillar", async () => {
  open(full, "pro");
  await frameReady();
  await applyCoach({ type: "add_pillar", payload: { name: "Ask us", description: "Answer one question a week." } }, "Add this pillar");
  const saved = lastSavedData();
  expect(saved.pillars.at(-1)).toMatchObject({ name: "Ask us", description: "Answer one question a week." });
  expectOriginalFieldsKept(full, saved, []);
});
