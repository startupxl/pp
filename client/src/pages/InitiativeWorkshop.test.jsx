import { screen, fireEvent } from "@testing-library/react";
import { test, expect, vi } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { standardPageTests, renderFrameworkPage, frameReady } from "../test/pageKit";
import { full } from "../fixtures/initiative_workshop";
import InitiativeWorkshop from "./InitiativeWorkshop";

const open = (fixture) => renderFrameworkPage(InitiativeWorkshop, { route: "initiative-workshop", type: "initiative_workshop", fixture });

standardPageTests({
  Page: InitiativeWorkshop,
  route: "initiative-workshop",
  type: "initiative_workshop",
  full,
  edit: {
    name: "editing the why",
    run: async (s) => fireEvent.change(s.getByRole("textbox", { name: "Why" }), { target: { value: "Delivery costs are rising" } }),
    paths: ["why"],
    expect: (saved) => expect(saved.why).toBe("Delivery costs are rising"),
  },
});

test("shows the one-sentence summary once all three are filled", async () => {
  open(full);
  await frameReady();
  expect(screen.getByRole("region", { name: "The initiative in one go" })).toHaveTextContent("We are building A click-and-collect counter");
});

test("with a part missing, says which", async () => {
  open({ what: "A pickup counter", why: "", how: "" });
  await frameReady();
  expect(screen.getByRole("region", { name: "The initiative in one go" })).toHaveTextContent("Fill in why and how");
});
