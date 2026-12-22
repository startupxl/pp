// Loaded into the server under test with `node --import`. It answers the two calls the server makes to
// other companies (Google's sign-in keys and PayPal) so tests can sign in as made-up accounts.
// The server itself has no switch for this: the production code always asks Google and PayPal.
import fs from "fs";

const jwks = process.env.TEST_JWKS;
const paypalLog = process.env.TEST_PAYPAL_LOG;
const real = globalThis.fetch;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

globalThis.fetch = async (input, init) => {
  const url = String(input?.url || input);
  if (url.startsWith("https://www.googleapis.com/")) return new Response(jwks, { headers: { "content-type": "application/json" } });
  if (url.includes("paypal.com")) {
    fs.appendFileSync(paypalLog, `${init?.method || "GET"} ${new URL(url).pathname}\n`);
    if (url.endsWith("/oauth2/token")) return json({ access_token: "t", expires_in: 3600 });
    // I-GONE was already cancelled inside PayPal; I-STUCK is live but PayPal won't cancel it.
    if (url.endsWith("/cancel")) return /I-GONE|I-STUCK/.test(url) ? json({ message: "no" }, 422) : new Response(null, { status: 204 });
    if (url.includes("/subscriptions/")) return json({ status: url.includes("I-GONE") ? "CANCELLED" : "ACTIVE" });
    return json({ verification_status: "FAILURE" });
  }
  return real(input, init);
};
