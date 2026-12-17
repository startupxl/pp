import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/strategic_cascade";
import StrategicCascade from "./StrategicCascade";

const open = (fixture) => renderFrameworkPage(StrategicCascade, { route: "strategic-cascade", type: "strategic_cascade", fixture });

standardPageTests({
  Page: StrategicCascade,
  route: "strategic-cascade",
  type: "strategic_cascade",
  full,
  edit: {
    name: "writing the capabilities",
    run: async (s) => fireEvent.change(s.getByRole("textbox", { name: "Capabilities" }), { target: { value: "Examiner network." } }),
    paths: ["steps.capabilities.value"],
    expect: (saved) => expect(saved.steps.capabilities.value).toBe("Examiner network."),
  },
});

test("shows the strategy statement once the first three choices are made", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "Your strategy in one sentence" })).toHaveTextContent("We aim to become the app nurses use");
});

test("without the first three choices, says what's missing", async () => {
  open({ steps: { aspiration: { value: "Lead the market" } } });
  await frameReady();
  expect(screen.getByRole("region", { name: "Your strategy in one sentence" })).toHaveTextContent("Make the first three choices");
  expect(screen.getByRole("navigation", { name: "Steps" })).toBeInTheDocument();
});
