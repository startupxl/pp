import { render, act } from "@testing-library/react";
import { test, expect, vi } from "vitest";

const { authChanged, resetPlanCache } = vi.hoisted(() => ({ authChanged: { fn: null }, resetPlanCache: vi.fn() }));
vi.mock("firebase/auth", () => ({
  onAuthStateChanged: (_auth, cb) => {
    authChanged.fn = cb;
    return () => {};
  },
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  getAdditionalUserInfo: vi.fn(),
}));
vi.mock("../firebase", () => ({ auth: {}, googleProvider: {} }));
vi.mock("../api", () => ({ api: {}, setAuthTokenGetter: vi.fn() }));
vi.mock("../hooks/usePlan", () => ({ resetPlanCache }));

import { AuthProvider } from "../AuthContext";

test("a different signed-in user never sees the previous user's plan", () => {
  render(<AuthProvider><p>app</p></AuthProvider>);
  act(() => authChanged.fn({ uid: "a" }));
  const afterFirst = resetPlanCache.mock.calls.length;
  act(() => authChanged.fn({ uid: "a" })); // token refresh, same user
  expect(resetPlanCache.mock.calls.length).toBe(afterFirst);
  act(() => authChanged.fn(null)); // signed out
  act(() => authChanged.fn({ uid: "b" }));
  expect(resetPlanCache.mock.calls.length).toBe(afterFirst + 2);
});
