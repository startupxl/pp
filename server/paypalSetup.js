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

/** `setting` and `reason` are safe to show anyone; `message` is for the server log. */
const problem = (setting, reason, message) => ({ setting, reason, message });

/** Asks PayPal for one thing. Only a clear "no" is a problem; PayPal being down isn't our setup being wrong. */
async function ask(setting, fn, inspect) {
  try {
    return inspect(await fn());
  } catch (err) {
    if (err.status === 401) return problem("PAYPAL_CLIENT_SECRET", "refused", "PayPal refused PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET. Check that both come from the same PayPal app and the mode in PAYPAL_ENV.");
    return [400, 404].includes(err.status) ? problem(setting, "not found", `PayPal doesn't know the ${setting} value. ${MODE}`) : null;
  }
}

async function findProblems(paypal, env) {
  const missing = SETTINGS.filter((name) => !env[name]);
  if (missing.length) return missing.map((name) => problem(name, "missing", `${name} isn't set.`));

  const plan = (name) =>
    ask(name, () => paypal.getPlan(env[name]), (p) =>
      p?.status === "ACTIVE" ? null : problem(name, "not active", `The plan in ${name} isn't switched on in PayPal.`)
    );
  const found = await Promise.all([
    ask("PAYPAL_WEBHOOK_ID", () => paypal.getWebhook(env.PAYPAL_WEBHOOK_ID), (hook) => {
      if (!hook?.url?.endsWith("/api/billing/webhook")) return problem("PAYPAL_WEBHOOK_ID", "wrong address", `The webhook in PAYPAL_WEBHOOK_ID sends to ${hook?.url}, not to /api/billing/webhook on this app.`);
      const events = (hook.event_types || []).map((e) => e.name);
      const lacking = events.includes("*") ? [] : REQUIRED_EVENTS.filter((e) => !events.includes(e));
      return lacking.length ? problem("PAYPAL_WEBHOOK_ID", "missing events", `The PayPal webhook doesn't send: ${lacking.join(", ")}`) : null;
    }),
    plan("PAYPAL_PLAN_ID_PRO"),
    plan("PAYPAL_PLAN_ID_TEAM"),
  ]);
  // Wrong sign-in details fail all three questions with one and the same problem.
  return [...new Map(found.filter(Boolean).map((p) => [p.message, p])).values()];
}

/** Returns a function that gives the list of problems (empty = ready to sell), asking PayPal at most every few minutes. */
export function createSetupCheck({ paypal, env = process.env, now = Date.now, log = console.error }) {
  let last = null; // { at, answer: Promise<problem[]>, keep }
  return () => {
    if (last && now() - last.at < last.keep) return last.answer;
    const entry = { at: now(), keep: BAD_FOR };
    entry.answer = findProblems(paypal, env).then((problems) => {
      if (!problems.length) entry.keep = GOOD_FOR;
      problems.forEach((p) => log(`PayPal checkout is closed: ${p.message}`));
      return problems;
    });
    last = entry;
    return entry.answer;
  };
}

export const paypalProblems = createSetupCheck({ paypal: paypalClient });
