// Plan definitions and AI-assist allowances. Kept in one place so pricing
// changes only need to happen here (and in the principlepitch.com pricing
// section, which lives in a separate codebase — keep both in sync by hand).
// Owner decision (Dec 2026): AI features are Pro and Team only. Free has the
// full deterministic scoring engine but no AI coach and no AI-assist actions.
export const PLAN_LIMITS = {
  free: { label: "Free", monthlyActions: 0, perSeat: false, unlimited: false, aiIncluded: false },
  pro: { label: "Pro", monthlyActions: 150, perSeat: false, unlimited: false, aiIncluded: true },
  team: { label: "Team", monthlyActions: 400, perSeat: true, unlimited: false, aiIncluded: true },
  // Enterprise is sold as "pooled or unlimited" per the marketing page — treat
  // it as unlimited in-app until a real per-org pooled-quota system exists.
  enterprise: { label: "Enterprise", monthlyActions: null, perSeat: false, unlimited: true, aiIncluded: true },
};

export const ADDON_PACKS = [
  { actions: 100, priceUsd: 5 },
  { actions: 500, priceUsd: 20 },
];

/**
 * True while the subscription gives paid access: when it's active, or when the
 * customer cancelled but the period they already paid for hasn't ended yet.
 * Our Refund & Cancellation Policy promises the second case. "pending",
 * "suspended" (payment failed) and "expired" give no paid access.
 */
export function hasPaidAccess(subscription, now = new Date()) {
  if (!subscription || !subscription.plan || subscription.plan === "free") return false;
  if (subscription.status === "active") return true;
  if (subscription.status === "cancelled" && subscription.currentPeriodEnd) {
    const end = new Date(subscription.currentPeriodEnd);
    return !Number.isNaN(end.getTime()) && end > now;
  }
  return false;
}

/** The plan a PayPal plan id stands for, or null when it isn't one we sell. */
export function planForPaypalPlan(paypalPlanId) {
  if (!paypalPlanId) return null;
  if (paypalPlanId === process.env.PAYPAL_PLAN_ID_PRO) return "pro";
  if (paypalPlanId === process.env.PAYPAL_PLAN_ID_TEAM) return "team";
  return null;
}

// A subscription row with no plan (or no row at all) defaults to free.
export function planLimitsFor(subscription, now = new Date()) {
  const plan = hasPaidAccess(subscription, now) ? subscription.plan : "free";
  const config = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  const seats = subscription?.seats || 1;
  const monthlyActions = config.unlimited
    ? null
    : config.perSeat
    ? config.monthlyActions * seats
    : config.monthlyActions;
  return { plan, ...config, monthlyActions };
}

export function currentPeriod(date = new Date()) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
