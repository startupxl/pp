// Applies a verified PayPal webhook event to our local `subscriptions` table.
// Kept apart from the Express route so it can be tested with a fake PayPal client.
//
// currentPeriodEnd is the end of the period already paid for. It must move forward
// on every renewal (PAYMENT.SALE.COMPLETED), because a cancellation made inside
// PayPal arrives without a next billing time and falls back to the stored date.
// A stale date would end paid access early, against our Refund & Cancellation Policy.
//
// The plan always comes from PayPal's plan id, never from what was started last: people can
// start Pro, start Team, and then pay for the Pro one.
import { planForPaypalPlan } from "./plans.js";

/** The plan paid for. A row we already hold for this subscription covers plan ids retired since. */
const planOf = (paypalSub, row) =>
  planForPaypalPlan(paypalSub.plan_id) || (row?.paypalSubscriptionId === paypalSub.id ? row.plan : null);

/** The customer is back from PayPal: record what they paid for. Returns { status, body } for the route. */
export async function confirmSubscription({ userId, subscriptionId }, { store, paypal }) {
  const details = await paypal.getSubscription(subscriptionId);
  if (details.custom_id !== userId) return { status: 403, body: { error: "This subscription belongs to a different account." } };
  const row = await store.getSubscription(userId);
  const plan = planOf(details, row);
  if (!plan) return { status: 400, body: { error: "That subscription isn't for one of our plans. Email hello@principlepitch.com and we'll sort it out." } };

  const status = details.status?.toLowerCase() || "pending";
  // Only a paid subscription may take the place of another one.
  if (status !== "active" && row?.paypalSubscriptionId !== subscriptionId) return { status: 200, body: { plan: row?.plan || "free", status } };
  const sub = await store.upsertSubscription(userId, {
    plan,
    status,
    paypalSubscriptionId: subscriptionId,
    paypalPlanId: details.plan_id,
    currentPeriodEnd: details.billing_info?.next_billing_time || null,
  });
  return { status: 200, body: { plan: sub.plan, status: sub.status } };
}

async function nextBillingTime(paypal, paypalSubscriptionId) {
  try {
    const details = await paypal.getSubscription(paypalSubscriptionId);
    return details?.billing_info?.next_billing_time || null;
  } catch {
    return null;
  }
}

export async function applyWebhookEvent(event, { store, paypal }) {
  const resource = event?.resource || {};

  // Renewal charges: the resource is the sale; billing_agreement_id is the subscription.
  if (event?.event_type === "PAYMENT.SALE.COMPLETED") {
    const paypalSubscriptionId = resource.billing_agreement_id;
    if (!paypalSubscriptionId) return;
    const sub = await store.getSubscriptionByPaypalId(paypalSubscriptionId);
    if (!sub) return;
    const end = await nextBillingTime(paypal, paypalSubscriptionId);
    if (end) await store.upsertSubscription(sub.userId, { currentPeriodEnd: end });
    return;
  }

  const paypalSubscriptionId = resource.id;
  if (!paypalSubscriptionId) return;
  const sub = await store.getSubscriptionByPaypalId(paypalSubscriptionId);
  const starts = ["BILLING.SUBSCRIPTION.ACTIVATED", "BILLING.SUBSCRIPTION.RE-ACTIVATED", "BILLING.SUBSCRIPTION.CREATED"].includes(event.event_type);
  // Only a subscription that starts may be matched by account. Anything else about one we
  // don't hold is an abandoned checkout, and must not touch the subscription being paid for.
  const userId = sub?.userId || (starts ? resource.custom_id : null);
  if (!userId) return;
  const plan = planOf(resource, sub);

  switch (event.event_type) {
    case "BILLING.SUBSCRIPTION.ACTIVATED":
    case "BILLING.SUBSCRIPTION.RE-ACTIVATED":
      if (!plan) {
        console.warn(`PayPal activated ${paypalSubscriptionId} on a plan we don't sell (${resource.plan_id})`);
        break;
      }
      await store.upsertSubscription(userId, {
        plan,
        status: "active",
        paypalSubscriptionId,
        paypalPlanId: resource.plan_id,
        currentPeriodEnd: resource.billing_info?.next_billing_time || null,
      });
      break;
    case "BILLING.SUBSCRIPTION.UPDATED":
      await store.upsertSubscription(userId, {
        currentPeriodEnd: resource.billing_info?.next_billing_time || null,
      });
      break;
    case "BILLING.SUBSCRIPTION.CREATED":
      // Already recorded as "pending" by POST /subscribe before the user
      // even reaches PayPal's approval page — handled defensively in case
      // the webhook ever arrives first.
      if (!plan || (!sub && (await store.getSubscription(userId)))) break;
      await store.upsertSubscription(userId, {
        plan,
        status: sub?.status || "pending",
        paypalSubscriptionId,
        paypalPlanId: resource.plan_id || sub?.paypalPlanId || null,
      });
      break;
    case "BILLING.SUBSCRIPTION.PAYMENT.FAILED":
      // Don't downgrade on the first failed charge — PayPal retries on its own
      // dunning schedule and sends SUSPENDED or CANCELLED if it gives up.
      console.warn(`PayPal payment failed for subscription ${paypalSubscriptionId} (user ${userId})`);
      break;
    case "BILLING.SUBSCRIPTION.CANCELLED":
      // Cancelled (in the app or inside PayPal): access continues to the end of
      // the paid period. Use PayPal's date if the event carries one; an update
      // without a date keeps the stored one, which renewals keep current.
      await store.upsertSubscription(userId, {
        status: "cancelled",
        currentPeriodEnd: resource.billing_info?.next_billing_time || null,
      });
      break;
    case "BILLING.SUBSCRIPTION.EXPIRED":
      await store.upsertSubscription(userId, { status: "expired" });
      break;
    case "BILLING.SUBSCRIPTION.SUSPENDED":
      // PayPal gave up collecting a payment: the account moves to Free.
      await store.upsertSubscription(userId, { status: "suspended" });
      break;
    default:
      break;
  }
}
