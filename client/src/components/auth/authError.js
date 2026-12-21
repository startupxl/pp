const MESSAGES = [
  [["user-not-found", "wrong-password", "invalid-credential"], "That email and password don't match. Try again or reset your password."],
  [["too-many-requests"], "Too many attempts. Wait a few minutes, then try again."],
  [["popup-closed-by-user", "cancelled-popup-request"], "Google sign-in was closed before it finished. Try again."],
  [["popup-blocked"], "Your browser blocked the Google window. Allow pop-ups for this site, then try again."],
  [["network-request-failed"], "We couldn't reach the sign-in service. Check your connection, then try again."],
  [["user-disabled"], "This account has been turned off. Contact us if you think that's a mistake."],
  [["email-already-in-use"], "There's already an account with this email. Sign in instead."],
  [["weak-password"], "Use a password of at least 6 characters."],
  [["invalid-email"], "That email address doesn't look right. Check it and try again."],
];

/** What to tell someone when signing in or up fails. Firebase's own wording is never shown. */
export function authError(err) {
  const code = err?.code || "";
  const known = MESSAGES.find(([codes]) => codes.some((c) => code.includes(c)));
  if (known) return known[1];
  return (!code && err?.message) || "Something went wrong. Try again.";
}
