// Verifies Firebase Authentication ID tokens without needing firebase-admin
// or a service account key: Firebase ID tokens are standard JWTs signed by
// Google, so we fetch Google's public JWKS and verify the signature +
// standard claims (issuer/audience/expiry) directly. This keeps the backend
// dependency-light and avoids managing a service account secret on Hostinger.
import { createRemoteJWKSet, jwtVerify } from "jose";
import { limitPerMinute } from "./limits.js";

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "principlepitch";
const ISSUER = `https://securetoken.google.com/${PROJECT_ID}`;
const JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const jwks = createRemoteJWKSet(new URL(JWKS_URL));

/**
 * Verifies a Firebase ID token (the JWT the client SDK produces via
 * `user.getIdToken()`). Returns the decoded payload on success — notably
 * `sub` (the stable Firebase UID to use as our internal user id), `email`,
 * and `name`. Throws if the token is missing, expired, or invalid.
 */
export async function verifyFirebaseToken(idToken) {
  const { payload } = await jwtVerify(idToken, jwks, {
    issuer: ISSUER,
    audience: PROJECT_ID,
  });
  return payload;
}

// Autosave sends at most two requests a second, so this only stops runaway scripts.
const limit = limitPerMinute("all", 300);

/**
 * Express middleware: requires a valid `Authorization: Bearer <idToken>`
 * header, attaches `req.user = { uid, email, name, signedInAt }` on success.
 */
export function requireAuth() {
  return async (req, res, next) => {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ error: "Missing or invalid Authorization header" });
    }
    try {
      const payload = await verifyFirebaseToken(token);
      req.user = {
        uid: payload.sub,
        email: payload.email,
        name: payload.name || payload.email,
        signedInAt: Number(payload.auth_time) || 0, // when they last typed a password or used Google, in seconds
      };
    } catch (err) {
      return res.status(401).json({ error: "Invalid or expired session, please sign in again" });
    }
    res.set("Cache-Control", "no-store"); // someone's own data
    limit(req, res, next);
  };
}

const RECENT_SECONDS = 10 * 60;

/** After requireAuth(): for actions that can't be undone, only a sign-in from the last ten minutes counts. */
export function requireRecentSignIn(req, res, next) {
  if (Date.now() / 1000 - req.user.signedInAt <= RECENT_SECONDS) return next();
  res.status(401).json({ error: "Sign in again to confirm it's you, then try once more. Nothing was deleted.", code: "RECENT_SIGN_IN_REQUIRED" });
}
