// Security headers for every response. The hosts listed are the ones Firebase sign-in needs
// (Google's popup helper, the project's auth frame, and the token endpoints); PayPal checkout
// is a full-page redirect, so it needs none. If reCAPTCHA is ever turned on in Firebase, add
// https://www.google.com/recaptcha/ and https://www.gstatic.com/recaptcha/ to script-src and frame-src.
const AUTH_DOMAIN = `https://${process.env.FIREBASE_PROJECT_ID || "principlepitch"}.firebaseapp.com`;

const CSP = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://apis.google.com",
  `frame-src ${AUTH_DOMAIN}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export function webHeaders(req, res, next) {
  res.set({
    "Content-Security-Policy": CSP,
    "Strict-Transport-Security": "max-age=31536000",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups", // the Google sign-in popup must reach us
  });
  next();
}
