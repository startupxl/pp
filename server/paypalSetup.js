// Is PayPal set up well enough to sell? A client id and secret are enough to take a payment, but
// without a working webhook we'd never hear about cancellations and failed payments made at PayPal,
// and people would keep a plan they no longer pay for. So checkout stays closed until PayPal
// confirms the webhook and both plans. Problems go to the server log; visitors see a plain message.
import * as paypalClient from "./paypal.js";

const SETTINGS = ["PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET", "PAYPAL_WEBHOOK_ID", "PAYPAL_PLAN_ID_PRO", "PAYPAL_PLAN_ID_TEAM"];

/** The events applyWebhookEvent (billingEvents.js) needs to keep plans right. */
export const REQUIRED_EVENTS = [
  "BILLING.SUBSCRIPTION.ACTIVATED",
  "BILLING.SUBSCRIPTION.CANCELLED",
  "BILLING.SUBSCRIPTION.EXPIRED",
  "BILLING.SUBSCRIPTION.SUSPENDED",
  "PAYMENT.SALE.COMPLETED",
];

const GOOD_FOR = 10 * 60_000;
const BAD_FOR = 30_000;
const MODE = "Check that it belongs to the same PayPal app and mode (PAYPAL_ENV) as the client id.";

/** Asks PayPal for one thing. Only a clear "no" is a problem; PayPal being down isn't our setup being wrong. */
async function ask(fn, unknown, inspect) {
  try {
    return inspect(await fn());
  } catch (err) {
    if (err.status === 401) return "PayPal refused PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET. Check that both are for the mode in PAYPAL_ENV.";
    return [400, 404].includes(err.status) ? unknown : null;
  }
}

async function findProblems(paypal, env) {
  const missing = SETTINGS.filter((name) => !env[name]);
  if (missing.length) return [`Not set: ${missing.join(", ")}`];

  const plan = (name) =>
    ask(() => paypal.getPlan(env[name]), `PayPal doesn't know the plan in ${name}. ${MODE}`, (p) =>
      p?.status === "ACTIVE" ? null : `The plan in ${name} isn't switched on in PayPal.`
    );
  const found = await Promise.all([
    ask(() => paypal.getWebhook(env.PAYPAL_WEBHOOK_ID), `PayPal doesn't know the webhook in PAYPAL_WEBHOOK_ID. ${MODE}`, (hook) => {
      if (!hook?.url?.endsWith("/api/billing/webhook")) return `The webhook in PAYPAL_WEBHOOK_ID sends to ${hook?.url}, not to /api/billing/webhook on this app.`;
      const events = (hook.event_types || []).map((e) => e.name);
      const lacking = events.includes("*") ? [] : REQUIRED_EVENTS.filter((e) => !events.includes(e));
      return lacking.length ? `The PayPal webhook doesn't send: ${lacking.join(", ")}` : null;
    }),
    plan("PAYPAL_PLAN_ID_PRO"),
    plan("PAYPAL_PLAN_ID_TEAM"),
  ]);
  return [...new Set(found.filter(Boolean))];
}

/** Returns a function that gives the list of problems (empty = ready to sell), asking PayPal at most every few minutes. */
export function createSetupCheck({ paypal, env = process.env, now = Date.now, log = console.error }) {
  let last = null; // { at, answer: Promise<string[]>, keep }
  return () => {
    if (last && now() - last.at < last.keep) return last.answer;
    const entry = { at: now(), keep: BAD_FOR };
    entry.answer = findProblems(paypal, env).then((problems) => {
      if (!problems.length) entry.keep = GOOD_FOR;
      problems.forEach((p) => log(`PayPal checkout is closed: ${p}`));
      return problems;
    });
    last = entry;
    return entry.answer;
  };
}

export const paypalProblems = createSetupCheck({ paypal: paypalClient });
