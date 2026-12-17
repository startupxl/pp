import { render, screen, fireEvent, act, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { test, expect, vi, beforeEach } from "vitest";

vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));

import { mockApi, frameReady } from "../test/pageKit";
import { full, fresh, committed, analysis } from "../fixtures/swot";
import Workshop from "./Workshop";
import Dashboard from "./Dashboard";

const wait = (ms) => act(() => new Promise((r) => setTimeout(r, ms)));

function open(path, session) {
  for (const fn of Object.values(mockApi)) fn.mockReset();
  mockApi.getSession.mockResolvedValue(structuredClone(session));
  mockApi.updateSession.mockImplementation(async (id, patch) => ({ ...session, ...patch }));
  mockApi.listDocuments.mockResolvedValue({ documents: [] });
  mockApi.getSessions.mockResolvedValue({ sessions: [] });
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/workshop/:id" element={<Workshop />} />
        <Route path="/dashboard/:id" element={<Dashboard />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => vi.useRealTimers());

test("opening the workshop saves nothing", async () => {
  open("/workshop/1", full);
  await frameReady();
  await wait(700);
  expect(mockApi.updateSession).not.toHaveBeenCalled();
});

test("opening the results saves nothing", async () => {
  open("/dashboard/1", committed);
  await frameReady();
  await wait(700);
  expect(mockApi.updateSession).not.toHaveBeenCalled();
});

test("editing the context saves only the context", async () => {
  open("/workshop/1", full);
  await frameReady();
  fireEvent.change(screen.getByRole("textbox", { name: "Describe your situation" }), { target: { value: "New context." } });
  await wait(650);
  expect(mockApi.updateSession).toHaveBeenCalledTimes(1);
  expect(mockApi.updateSession.mock.calls[0]).toEqual(["1", { contextText: "New context." }]);
});

test("generate sends the context and shows the four quadrants", async () => {
  open("/workshop/1", { ...fresh, contextText: "We roast coffee." });
  await frameReady();
  mockApi.generateAnalysis.mockResolvedValue({ session: { ...full, contextText: "We roast coffee." }, analysis });
  fireEvent.click(screen.getByRole("button", { name: "Generate the analysis" }));
  await wait(0);
  expect(mockApi.generateAnalysis).toHaveBeenCalledWith("1", "We roast coffee.");
  for (const [name, item] of [["Strengths", "Loyal local customer base"], ["Weaknesses", "No online ordering today"], ["Opportunities", "Office coffee contracts"], ["Threats", "Rising green-bean prices"]]) {
    expect(within(screen.getByRole("region", { name })).getByText(item)).toBeInTheDocument();
  }
});

test("generate is disabled until there is context", async () => {
  open("/workshop/1", fresh);
  await frameReady();
  expect(screen.getByRole("button", { name: "Generate the analysis" })).toBeDisabled();
});

test("commit goes to the results page", async () => {
  open("/workshop/1", full);
  await frameReady();
  mockApi.commitSession.mockResolvedValue(committed);
  fireEvent.click(screen.getByRole("button", { name: "Commit to strategy" }));
  await wait(0);
  expect(mockApi.commitSession).toHaveBeenCalledWith("1");
  expect(await screen.findByRole("region", { name: "Summary" })).toHaveTextContent("Subscriptions show real upside");
});

test("results lead with the summary and show quadrants and strategies, without made-up numbers", async () => {
  open("/dashboard/1", committed);
  await frameReady();
  expect(screen.getByRole("region", { name: "Summary" })).toHaveTextContent("anchored by a loyal local base");
  expect(within(screen.getByRole("region", { name: "Threats" })).getByText("National subscription brands")).toBeInTheDocument();
  expect(screen.getByText("Growth strategy")).toBeInTheDocument();
  expect(screen.getByText("Priority: high")).toBeInTheDocument();
  expect(screen.queryByText(/Alex Rivera/)).toBeNull();
  expect(screen.queryByText(/viability/i)).toBeNull();
  expect(screen.getByRole("link", { name: "Edit the context" })).toHaveAttribute("href", "/workshop/1");
});

test("results without an analysis point back to the workshop", async () => {
  open("/dashboard/1", fresh);
  await frameReady();
  expect(screen.getByRole("link", { name: "Go to the workshop" })).toHaveAttribute("href", "/workshop/1");
});
