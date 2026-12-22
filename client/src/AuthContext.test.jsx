import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { test, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => ({ api: { recordConsent: vi.fn() }, listen: null }));
vi.mock("./firebase", () => ({ auth: { currentUser: null }, googleProvider: {} }));
vi.mock("./api", () => ({ api: h.api, setAuthTokenGetter: vi.fn() }));
vi.mock("./hooks/usePlan", () => ({ resetPlanCache: vi.fn() }));
vi.mock("firebase/auth", () => ({
  onAuthStateChanged: (_, fn) => { h.listen = fn; return () => {}; },
  createUserWithEmailAndPassword: vi.fn(async () => ({ user: { uid: "u1" } })),
  signInWithEmailAndPassword: vi.fn(), signInWithPopup: vi.fn(), signOut: vi.fn(), updateProfile: vi.fn(), getAdditionalUserInfo: vi.fn(),
}));

import { AuthProvider, useAuth } from "./AuthContext";
import { TERMS_VERSION } from "./legal";

function Button() {
  const { signup } = useAuth();
  return <button onClick={() => signup("a@example.com", "password1", "Ada")}>go</button>;
}

beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); vi.spyOn(console, "error").mockImplementation(() => {}); });

test("terms acceptance that couldn't be saved at sign-up is saved the next time that person opens the app", async () => {
  h.api.recordConsent.mockRejectedValueOnce(new Error("offline"));
  render(<AuthProvider><Button /></AuthProvider>);
  await userEvent.click(screen.getByText("go"));
  await waitFor(() => expect(h.api.recordConsent).toHaveBeenCalledTimes(1));

  h.api.recordConsent.mockResolvedValue({});
  h.listen({ uid: "someone-else" });
  expect(h.api.recordConsent).toHaveBeenCalledTimes(1);
  h.listen({ uid: "u1" });
  await waitFor(() => expect(h.api.recordConsent).toHaveBeenCalledTimes(2));
  expect(h.api.recordConsent).toHaveBeenLastCalledWith({ termsVersion: TERMS_VERSION, method: "signup" });
  await waitFor(() => expect(localStorage.getItem("pp.terms")).toBeNull());
  h.listen({ uid: "u1" });
  expect(h.api.recordConsent).toHaveBeenCalledTimes(2);
});
