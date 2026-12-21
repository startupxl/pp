import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("../api", () => ({
  api: {
    getDocument: vi.fn(),
    updateDocument: vi.fn(),
    getSession: vi.fn(),
    updateSession: vi.fn(),
  },
}));
import { api } from "../api";
import { useFrameworkDoc } from "./useFrameworkDoc";

const stored = { id: "7", title: "Runway", type: "burn_rate", data: { cashBalance: 1000, fixedCosts: [{ name: "Rent", amount: 10 }] } };

async function loaded(opts = {}) {
  const hook = renderHook((p) => useFrameworkDoc(p), { initialProps: { id: "7", ...opts } });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getDocument.mockResolvedValue(structuredClone(stored));
  api.updateDocument.mockImplementation(async (id, patch) => ({ ...stored, ...patch }));
});
afterEach(() => vi.useRealTimers());

describe("useFrameworkDoc", () => {
  test("loads without saving", async () => {
    const { result } = await loaded();
    expect(result.current.title).toBe("Runway");
    expect(result.current.data.cashBalance).toBe(1000);
    expect(result.current.saveState).toBe("saved");
    expect(api.updateDocument).not.toHaveBeenCalled();
  });

  test("debounces edits and sends the latest data once", async () => {
    const { result } = await loaded();
    vi.useFakeTimers();
    act(() => result.current.update({ ...result.current.data, cashBalance: 1 }));
    act(() => result.current.update((d) => ({ ...d, cashBalance: 2 })));
    act(() => result.current.update((d) => ({ ...d, cashBalance: 3 })));
    expect(result.current.saveState).toBe("saving");
    expect(result.current.data.cashBalance).toBe(3);
    await act(async () => { await vi.advanceTimersByTimeAsync(499); });
    expect(api.updateDocument).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(api.updateDocument).toHaveBeenCalledTimes(1);
    expect(api.updateDocument).toHaveBeenCalledWith("7", { data: { cashBalance: 3, fixedCosts: [{ name: "Rent", amount: 10 }] } });
    expect(result.current.saveState).toBe("saved");
  });

  test("functional update uses current data", async () => {
    const { result } = await loaded();
    act(() => result.current.update((d) => ({ ...d, fixedCosts: [...d.fixedCosts, { name: "Ads", amount: 5 }] })));
    act(() => result.current.update((d) => ({ ...d, fixedCosts: [...d.fixedCosts, { name: "SaaS", amount: 1 }] })));
    expect(result.current.data.fixedCosts.map((c) => c.name)).toEqual(["Rent", "Ads", "SaaS"]);
  });

  test("rename saves the title immediately", async () => {
    const { result } = await loaded();
    await act(async () => { await result.current.rename("Runway v2"); });
    expect(api.updateDocument).toHaveBeenCalledWith("7", { title: "Runway v2" });
    expect(result.current.title).toBe("Runway v2");
    await act(async () => { await result.current.rename("Runway v2"); });
    expect(api.updateDocument).toHaveBeenCalledTimes(1);
  });

  test("error then retry", async () => {
    const { result } = await loaded();
    vi.useFakeTimers();
    api.updateDocument.mockRejectedValueOnce(new Error("offline"));
    act(() => result.current.update((d) => ({ ...d, cashBalance: 42 })));
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(result.current.saveState).toBe("error");
    expect(result.current.data.cashBalance).toBe(42);
    await act(async () => { await result.current.retry(); });
    expect(api.updateDocument).toHaveBeenCalledTimes(2);
    expect(api.updateDocument.mock.calls[1][1].data.cashBalance).toBe(42);
    expect(result.current.saveState).toBe("saved");
  });

  test("switching documents sends the first one's edit to the first one, and a failure never spills onto the second", async () => {
    api.getDocument.mockImplementation(async (id) =>
      id === "8" ? { id: "8", title: "Other", type: "burn_rate", data: { cashBalance: 5 } } : structuredClone(stored)
    );
    const hook = await loaded();
    api.updateDocument.mockRejectedValueOnce(new Error("offline"));
    act(() => hook.result.current.update((d) => ({ ...d, cashBalance: 42 })));
    hook.rerender({ id: "8" });
    await waitFor(() => expect(hook.result.current.data?.cashBalance).toBe(5));
    expect(api.updateDocument).toHaveBeenCalledTimes(1);
    expect(api.updateDocument.mock.calls[0][0]).toBe("7");
    expect(hook.result.current.saveState).toBe("saved");
    await act(async () => { await hook.result.current.retry(); });
    expect(api.updateDocument.mock.calls.filter(([id]) => id === "8")).toHaveLength(0);
    expect(hook.result.current.doc.id).toBe("8");
  });

  test("flushes a pending save on unmount", async () => {
    const { result, unmount } = await loaded();
    vi.useFakeTimers();
    act(() => result.current.update((d) => ({ ...d, cashBalance: 9 })));
    unmount();
    expect(api.updateDocument).toHaveBeenCalledWith("7", { data: { cashBalance: 9, fixedCosts: [{ name: "Rent", amount: 10 }] } });
  });

  test("defaults fill missing fields in memory only", async () => {
    const { result } = await loaded({ defaults: (d) => ({ monthlyRevenue: 0, ...d }) });
    expect(result.current.data.monthlyRevenue).toBe(0);
    expect(result.current.data.cashBalance).toBe(1000);
    expect(api.updateDocument).not.toHaveBeenCalled();
  });

  test("a missing document reports notFound", async () => {
    api.getDocument.mockRejectedValueOnce(Object.assign(new Error("Not found"), { status: 404 }));
    const { result } = renderHook(() => useFrameworkDoc({ id: "99" }));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.notFound).toBe(true);
  });

  test("a failed load keeps its error, isn't notFound, and reload() opens the document without saving", async () => {
    api.getDocument.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { result } = await loaded();
    expect(result.current.notFound).toBe(false);
    expect(result.current.error).toBeInstanceOf(TypeError);
    expect(result.current.data).toBeNull();
    act(() => result.current.reload());
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data?.cashBalance).toBe(1000));
    expect(result.current.error).toBeNull();
    expect(api.updateDocument).not.toHaveBeenCalled();
  });

  test("session source uses getSession and updateSession", async () => {
    api.getSession.mockResolvedValue({ id: 3, title: "SWOT", userId: "u", stage: "context", contextText: "abc", committed: false, createdAt: "x", updatedAt: "y" });
    api.updateSession.mockImplementation(async (id, patch) => ({ id: 3, title: "SWOT", ...patch }));
    const { result } = renderHook(() => useFrameworkDoc({ source: "session", id: "3" }));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual({ stage: "context", contextText: "abc", committed: false });
    vi.useFakeTimers();
    act(() => result.current.update((d) => ({ ...d, contextText: "abcd" })));
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(api.updateSession).toHaveBeenCalledWith("3", { stage: "context", contextText: "abcd", committed: false });
  });
});
