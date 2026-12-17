import { renderHook, waitFor, act } from "@testing-library/react";
import { test, expect, vi, beforeEach } from "vitest";

vi.mock("../api", () => ({ api: { getBillingStatus: vi.fn() } }));
import { api } from "../api";
import { usePlan, resetPlanCache } from "./usePlan";

beforeEach(() => {
  vi.clearAllMocks();
  resetPlanCache();
});

test("a Pro plan includes AI", async () => {
  api.getBillingStatus.mockResolvedValue({ plan: "pro", aiIncluded: true });
  const { result } = renderHook(() => usePlan());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current).toMatchObject({ plan: "pro", aiIncluded: true });
});

test("an error counts as Free with no AI", async () => {
  api.getBillingStatus.mockRejectedValue(new Error("offline"));
  const { result } = renderHook(() => usePlan());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current).toMatchObject({ plan: "free", aiIncluded: false });
});

test("the status is fetched once and shared", async () => {
  api.getBillingStatus.mockResolvedValue({ plan: "team", aiIncluded: true });
  const a = renderHook(() => usePlan());
  await waitFor(() => expect(a.result.current.loading).toBe(false));
  const b = renderHook(() => usePlan());
  expect(b.result.current).toMatchObject({ loading: false, plan: "team" });
  expect(api.getBillingStatus).toHaveBeenCalledTimes(1);
});

test("a failed fetch is not remembered: the next page asks again", async () => {
  api.getBillingStatus.mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ plan: "pro", aiIncluded: true });
  const a = renderHook(() => usePlan());
  await waitFor(() => expect(a.result.current.loading).toBe(false));
  expect(a.result.current.plan).toBe("free");
  const b = renderHook(() => usePlan());
  await waitFor(() => expect(b.result.current.plan).toBe("pro"));
});

test("resetting the cache refreshes hooks already on screen (after upgrading)", async () => {
  api.getBillingStatus.mockResolvedValueOnce({ plan: "free", aiIncluded: false }).mockResolvedValue({ plan: "pro", aiIncluded: true });
  const { result } = renderHook(() => usePlan());
  await waitFor(() => expect(result.current.plan).toBe("free"));
  act(() => resetPlanCache());
  await waitFor(() => expect(result.current).toMatchObject({ plan: "pro", aiIncluded: true }));
});
