// Applies a verified PayPal webhook event to our local `subscriptions` table.
// Kept apart from the Express route so it can be tested with a fake PayPal client.
//
// currentPeriodEnd is the end of the period already paid for. It must move forward
// on every renewal (PAYMENT.SALE.COMPLETED), because a cancellation made inside
// PayPal arrives without a next billing time and falls back to the stored date.
// A stale date would end paid access early, against our Refund & Cancellation Policy.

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
  const userId = sub?.userId || resource.custom_id;
  if (!userId) return;

  switch (event.event_type) {
    case "BILLING.SUBSCRIPTION.ACTIVATED":
    case "BILLING.SUBSCRIPTION.RE-ACTIVATED":
      await store.upsertSubscription(userId, {
        status: "active",
        paypalSubscriptionId,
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
      await store.upsertSubscription(userId, {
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
