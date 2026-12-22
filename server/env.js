// Loaded first, before anything reads a setting. Values pasted into a dashboard often pick up a
// space or a line break, which PayPal then refuses; and PayPal's own site calls live "production".
import "dotenv/config";

for (const name of Object.keys(process.env)) {
  if (name.startsWith("PAYPAL_")) process.env[name] = process.env[name].trim();
}
const mode = (process.env.PAYPAL_ENV || "").toLowerCase();
if (mode) process.env.PAYPAL_ENV = mode === "production" ? "live" : mode;
