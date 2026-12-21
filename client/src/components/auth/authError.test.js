import { test, expect } from "vitest";
import { authError } from "./authError";

test("sign-in problems are said in plain words, with what to do", () => {
  expect(authError({ code: "auth/invalid-credential" })).toBe("That email and password don't match. Try again or reset your password.");
  expect(authError({ code: "auth/popup-blocked" })).toBe("Your browser blocked the Google window. Allow pop-ups for this site, then try again.");
  expect(authError({ code: "auth/cancelled-popup-request" })).toMatch(/closed before it finished/);
  expect(authError({ code: "auth/network-request-failed" })).toBe("We couldn't reach the sign-in service. Check your connection, then try again.");
  expect(authError({ code: "auth/user-disabled" })).toMatch(/turned off/);
});

test("an unknown Firebase error never shows its raw message", () => {
  expect(authError({ code: "auth/internal-error", message: "Firebase: Error (auth/internal-error)." })).toBe("Something went wrong. Try again.");
  expect(authError()).toBe("Something went wrong. Try again.");
});

test("our own messages are kept", () => {
  expect(authError(new Error("Passwords don't match."))).toBe("Passwords don't match.");
});
