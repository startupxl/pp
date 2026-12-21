// Helpers for framework page tests. Each page test mocks these modules:
//
//   vi.mock("../api", async () => ({ api: (await import("../test/pageKit")).mockApi }));
//   vi.mock("../hooks/usePlan", async () => ({ usePlan: (await import("../test/pageKit")).mockUsePlan }));
//   vi.mock("../AuthContext", async () => ({ useAuth: (await import("../test/pageKit")).mockUseAuth }));
//
// then calls renderFrameworkPage(Page, { route, type, fixture }).
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { expect, vi, test, afterEach } from "vitest";

export const mockApi = {
  getDocument: vi.fn(),
  updateDocument: vi.fn(),
  getSession: vi.fn(),
  updateSession: vi.fn(),
  listDocuments: vi.fn(),
  getSessions: vi.fn(),
  generateAnalysis: vi.fn(),
  commitSession: vi.fn(),
  aiCoach: vi.fn(),
  aiNarrative: vi.fn(),
};

let plan = { loading: false, plan: "free", aiIncluded: false };
export const mockUsePlan = () => plan;
export const mockUseAuth = () => ({ user: { email: "test@example.com" }, logout: vi.fn() });

/** Renders a framework page at /<route>/1 with the fixture as the stored document's data. `failLoads`: errors the first loads fail with. */
export function renderFrameworkPage(Page, { route, type, fixture, title = "Test document", planName = "free", failLoads = [] }) {
  for (const fn of Object.values(mockApi)) fn.mockReset();
  plan = { loading: false, plan: planName, aiIncluded: planName !== "free" };
  mockApi.getDocument.mockResolvedValue({ id: 1, type, title, data: structuredClone(fixture) });
  for (const error of failLoads) mockApi.getDocument.mockRejectedValueOnce(error);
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

/** Waits until the frame has loaded the document (its breadcrumb is on screen). */
export const frameReady = () => screen.findByRole("navigation", { name: "Breadcrumb" });

function expectNoBrokenNumbers() {
  const text = document.body.textContent;
  expect(text).not.toMatch(/\bNaN\b/);
  expect(text).not.toMatch(/Infinity/);
}

/**
 * The spec's three tests for every framework page:
 * renders a full and an empty/old document (no NaN or Infinity on screen),
 * opening saves nothing, and one small edit saves data that keeps every
 * original field. `edit = { name, run: async (screen) => {}, paths: [...] }`.
 */
export function standardPageTests({ Page, route, type, full, sparse = {}, edit }) {
  const open = (fixture) => renderFrameworkPage(Page, { route, type, fixture });
  afterEach(() => vi.useRealTimers());

  test(`${type}: renders a full document`, async () => {
    open(full);
    await frameReady();
    expectNoBrokenNumbers();
  });

  test(`${type}: renders an empty or old document`, async () => {
    open(sparse);
    await frameReady();
    expectNoBrokenNumbers();
  });

  test(`${type}: opening saves nothing`, async () => {
    open(full);
    await frameReady();
    await act(() => new Promise((r) => setTimeout(r, 700)));
    expectNoSaveOnOpen();
  });

  if (edit) {
    test(`${type}: ${edit.name || "one edit"} saves and keeps every other field`, async () => {
      open(full);
      await frameReady();
      vi.useFakeTimers({ shouldAdvanceTime: true });
      await edit.run(screen);
      await act(() => vi.advanceTimersByTimeAsync(600));
      const saved = lastSavedData();
      expect(saved).toBeDefined();
      expectOriginalFieldsKept(full, saved, edit.paths || []);
      if (edit.expect) edit.expect(saved);
    });
  }
}

/**
 * On a page rendered with planName "pro": ask the coach, get one suggestion carrying
 * `action`, and click its button (named by the page's coach action label).
 * Waits for the debounced save afterwards.
 */
export async function applyCoach(action, label) {
  const userEvent = (await import("@testing-library/user-event")).default;
  mockApi.aiCoach.mockResolvedValue({ reply: "One idea.", suggestions: [{ id: "s1", title: "Idea", body: "Try this.", action }] });
  await userEvent.click(screen.getByRole("tab", { name: "Coach" }));
  await userEvent.click(screen.getByRole("button", { name: "Check my work" }));
  await userEvent.click(await screen.findByRole("button", { name: label }));
  await act(() => new Promise((r) => setTimeout(r, 650)));
}

/** True when NaN sits anywhere in a value. (JSON.stringify turns NaN into null, so it hides it.) */
export const hasNaN = (v) =>
  typeof v === "number" ? Number.isNaN(v) : Boolean(v) && typeof v === "object" && Object.values(v).some(hasNaN);
