// Helpers for framework page tests. Each page test mocks these modules:
//
//   vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
//   vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
//   vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));
//
// then calls renderFrameworkPage(Page, { route, type, fixture }).
import { render } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { expect, vi } from "vitest";

export const mockApi = {
  getDocument: vi.fn(),
  updateDocument: vi.fn(),
  getSession: vi.fn(),
  updateSession: vi.fn(),
  listDocuments: vi.fn(),
  getSessions: vi.fn(),
  aiCoach: vi.fn(),
  aiNarrative: vi.fn(),
};

let plan = { loading: false, plan: "free", aiIncluded: false };
export const mockUsePlan = () => plan;
export const mockUseAuth = () => ({ user: { email: "test@example.com" }, logout: vi.fn() });

/** Renders a framework page at /<route>/1 with the fixture as the stored document's data. */
export function renderFrameworkPage(Page, { route, type, fixture, title = "Test document", planName = "free" }) {
  for (const fn of Object.values(mockApi)) fn.mockReset();
  plan = { loading: false, plan: planName, aiIncluded: planName !== "free" };
  mockApi.getDocument.mockResolvedValue({ id: 1, type, title, data: structuredClone(fixture) });
  mockApi.updateDocument.mockImplementation(async (id, patch) => ({ id, type, title, data: fixture, ...patch }));
  mockApi.listDocuments.mockResolvedValue({ documents: [] });
  mockApi.getSessions.mockResolvedValue({ sessions: [] });
  const utils = render(
    <MemoryRouter initialEntries={[`/${route}/1`]}>
      <Routes>
        <Route path={`/${route}/:id`} element={<Page />} />
      </Routes>
    </MemoryRouter>
  );
  return { api: mockApi, ...utils };
}

/** The data sent by the most recent save. */
export function lastSavedData() {
  const calls = mockApi.updateDocument.mock.calls.filter(([, patch]) => patch && "data" in patch);
  return calls.length ? calls.at(-1)[1].data : undefined;
}

export function expectNoSaveOnOpen() {
  expect(mockApi.updateDocument).not.toHaveBeenCalled();
}

/** Every leaf path in an object ("costs.0.amount"). */
export function keyPaths(value, prefix = "") {
  if (value === null || typeof value !== "object") return prefix ? [prefix] : [];
  const entries = Object.entries(value);
  if (!entries.length) return prefix ? [prefix] : [];
  return entries.flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
}

function at(obj, path) {
  return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/**
 * Every field the stored document had is still in the saved data with the same
 * value, except the paths the test edited (and anything under them).
 */
export function expectOriginalFieldsKept(original, saved, edited = []) {
  const touched = (p) => edited.some((e) => p === e || p.startsWith(`${e}.`));
  for (const path of keyPaths(original)) {
    if (touched(path)) continue;
    const before = at(original, path);
    const after = at(saved, path);
    if (!Object.is(before, after) && JSON.stringify(before) !== JSON.stringify(after)) {
      throw new Error(`Saved data lost or changed "${path}": was ${JSON.stringify(before)}, now ${JSON.stringify(after)}`);
    }
  }
}
