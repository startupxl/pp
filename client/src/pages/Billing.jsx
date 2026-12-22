import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api";
import { resetPlanCache } from "../hooks/usePlan";
import { LEGAL_LINKS } from "../legal";
import { btn, btnPrimary, card, page } from "../components/ui";

function formatDate(value) {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime())
    ? d.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
    : null;
}

const PLANS = [
  {
    key: "free",
    name: "Free",
    price: "$0",
    actions: 0,
    blurb: "For individuals exploring their first frameworks. No AI features.",
  },
  {
    key: "pro",
    name: "Pro",
    price: "$19/mo",
    actions: 150,
    blurb: "For leaders and consultants who work in frameworks weekly.",
    featured: true,
  },
  {
    key: "team",
    name: "Team",
    price: "$39/user/mo",
    actions: 400,
    blurb: "For teams who use the AI coach every day. Each person has their own account.",
  },
];

export default function Billing() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [status, setStatus] = useState(null);
  const [usage, setUsage] = useState(null);
  const [billingConfigured, setBillingConfigured] = useState(true);
  const [busyPlan, setBusyPlan] = useState(null);
  const [message, setMessage] = useState("");

  async function refresh() {
    const [s, u, c] = await Promise.all([
      api.getBillingStatus(),
      api.getAIUsage(),
      api.getBillingConfig(),
    ]);
    setStatus(s);
    setUsage(u);
    setBillingConfigured(c.configured);
  }

  useEffect(() => {
    refresh().catch(() => {});
  }, []);

  // Handle the redirect back from PayPal's hosted approval page.
  useEffect(() => {
    const subscriptionId = searchParams.get("subscription_id");
    if (subscriptionId) {
      api
        .confirmSubscription(subscriptionId)
        .then(({ status: paid } = {}) => {
          if (["approval_pending", "approved", "pending"].includes(paid)) {
            // The address keeps the subscription id, so reloading asks PayPal again.
            return setMessage("PayPal is still processing your payment. Your plan starts as soon as it's done, usually within a few minutes. Reload this page to check.");
          }
          if (paid !== "active") {
            setSearchParams({}, { replace: true });
            return setMessage("This subscription isn't active in PayPal, so your plan hasn't changed. If you were charged, email hello@principlepitch.com.");
          }
          resetPlanCache(); // the sidebar and coach pick up the new plan now, not next session
          setMessage("Your subscription is confirmed. Thanks for upgrading!");
          setSearchParams({}, { replace: true });
          refresh().catch(() => {});
        })
        .catch((err) => setMessage(err.message || "Could not confirm the subscription."));
    } else if (searchParams.get("cancelled")) {
      setMessage("Checkout was cancelled. Nothing was charged.");
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubscribe(planKey) {
    setBusyPlan(planKey);
    setMessage("");
    try {
      const res = await api.subscribeToPlan(planKey);
      window.location.href = res.approveUrl;
    } catch (err) {
      setMessage(err.message || "Could not start checkout.");
      setBusyPlan(null);
    }
  }

  async function handleCancel() {
    const ends = formatDate(status?.currentPeriodEnd);
    if (
      !confirm(
        ends
          ? `Cancel your plan? You'll keep it, including AI features, until ${ends}. Then your account moves to Free, which has no AI features.`
          : "Cancel your plan? You'll keep it until the end of the period you've paid for. Then your account moves to Free, which has no AI features."
      )
    )
      return;
    setBusyPlan("cancel");
    setMessage("");
    try {
      const res = await api.cancelSubscription();
      resetPlanCache();
      const until = formatDate(res?.currentPeriodEnd);
      setMessage(
        until
          ? `Your subscription is cancelled. You keep your plan until ${until}, and you won't be charged again.`
          : "Your subscription is cancelled, and you won't be charged again."
      );
      await refresh();
    } catch (err) {
      setMessage(err.message || "Could not cancel.");
    } finally {
      setBusyPlan(null);
    }
  }

  const currentPlan = status?.plan || "free";
  const cancelledUntil = status?.status === "cancelled" ? formatDate(status?.currentPeriodEnd) : null;
  const paidPlanActive = currentPlan !== "free" && (status?.status === "active" || status?.status === "cancelled");

  const planName = PLANS.find((p) => p.key === currentPlan)?.name || "Free";
  const allowance = usage ? usage.monthlyActions + (usage.addonBalance || 0) : 0;

  return (
    <Layout>
      <div className={page}>
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-ink">Plan and billing</h1>
        <p className="mt-1 max-w-[640px] text-[15px] text-ink-2">
          Every plan has all 76 frameworks. The AI coach and AI-assist actions come with Pro and Team, and the allowance
          resets each calendar month.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          {!billingConfigured && (
            <p className="rounded-[10px] border border-[#fedf89] bg-warn-tint px-4 py-3 text-sm text-[#7a2e0e]">
              Checkout is unavailable right now. Email hello@principlepitch.com if you want to upgrade and we'll set it up.
            </p>
          )}
          {message && (
            <p role="status" className="rounded-[10px] border border-glow-1 bg-accent-tint px-4 py-3 text-sm text-ink">
              {message}
            </p>
          )}
        </div>

        <section aria-labelledby="your-plan" className={`${card} mt-6 flex flex-wrap items-center gap-x-8 gap-y-4 p-5`}>
          <div>
            <h2 id="your-plan" className="text-[13px] text-ink-3">Your plan</h2>
            <p className="text-2xl font-bold tracking-[-0.02em] text-ink">{planName}</p>
            {cancelledUntil ? (
              <p className="text-sm text-ink-2">Cancelled. You keep it until {cancelledUntil}, then move to Free. You won't be charged again.</p>
            ) : currentPlan !== "free" && formatDate(status?.currentPeriodEnd) ? (
              <p className="text-sm text-ink-2">Renews on {formatDate(status.currentPeriodEnd)}.</p>
            ) : currentPlan === "free" ? (
              <p className="text-sm text-ink-2">No AI features. Upgrade for the AI coach.</p>
            ) : null}
          </div>
          {usage && usage.aiIncluded !== false && (
            <div className="min-w-[220px] flex-1">
              {usage.unlimited ? (
                <p className="text-sm text-ink-2">Unlimited AI actions</p>
              ) : (
                <>
                  <div className="mb-1.5 h-2 overflow-hidden rounded bg-bg-soft" aria-hidden="true">
                    <div className="h-full rounded bg-accent" style={{ width: `${Math.min(100, (usage.used / (allowance || 1)) * 100)}%` }} />
                  </div>
                  <p className="mono text-[13px] text-ink-2">
                    {usage.used} of {allowance} AI actions used this month
                    {usage.addonBalance ? ` (includes ${usage.addonBalance} add-on)` : ""}
                  </p>
                </>
              )}
            </div>
          )}
        </section>

        <h2 className="mt-8 mb-3 text-[17px] font-semibold text-ink">Plans</h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLANS.map((p) => {
            const isCurrent = currentPlan === p.key && (p.key === "free" || paidPlanActive);
            return (
              <li
                key={p.key}
                className={`flex flex-col rounded-[16px] border bg-bg p-5 ${p.featured ? "border-accent shadow-[0_0_0_3px_var(--color-accent-tint)]" : "border-line"}`}
              >
                <h3 className="text-[15px] font-bold text-ink">{p.name}</h3>
                <p className="mono mt-1 text-2xl font-bold text-ink">{p.price}</p>
                <p className="mt-1 text-sm text-ink-2">{p.blurb}</p>
                <p className="mt-3 mb-5 flex items-center gap-1.5 text-sm text-ink">
                  <Icon name={p.actions ? "auto_awesome" : "block"} className={`text-[18px] ${p.actions ? "text-accent" : "text-ink-3"}`} />
                  {p.actions ? `AI coach and ${p.actions} AI-assist actions a month` : "No AI features"}
                </p>
                <div className="mt-auto">
                  {isCurrent ? (
                    <p className="rounded-[10px] bg-bg-soft py-2.5 text-center text-sm font-semibold text-ink-2">
                      {cancelledUntil && p.key !== "free" ? `Current plan, ends ${cancelledUntil}` : "Current plan"}
                    </p>
                  ) : p.key === "free" ? null : (
                    <button
                      type="button"
                      onClick={() => handleSubscribe(p.key)}
                      disabled={!billingConfigured || busyPlan === p.key || paidPlanActive}
                      className={`${p.featured ? btnPrimary : btn} w-full justify-center disabled:opacity-50`}
                    >
                      {busyPlan === p.key ? "Opening PayPal…" : `Get ${p.name}`}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 rounded-[16px] border border-line bg-bg-soft p-4 text-[13px] leading-relaxed text-ink-2">
          <p className="mb-1">
            <b className="text-ink">How paid plans work.</b> Prices are in US dollars. You pay through PayPal, which shows the
            total, including any tax, before you confirm. Your plan renews automatically each month until you cancel.
          </p>
          <p>
            You can cancel here at any time. You keep your plan until the end of the period you&apos;ve paid for, and you
            won&apos;t be charged again. See our{" "}
            <a href={LEGAL_LINKS.terms} target="_blank" rel="noopener" className="underline">Terms of Service</a> and{" "}
            <a href={LEGAL_LINKS.refunds} target="_blank" rel="noopener" className="underline">Refund and Cancellation Policy</a>.
          </p>
        </div>

        {currentPlan !== "free" && status?.status === "active" && (
          <button
            type="button"
            onClick={handleCancel}
            disabled={busyPlan === "cancel"}
            className="mt-5 text-sm font-semibold text-flag hover:underline disabled:opacity-60"
          >
            {busyPlan === "cancel" ? "Cancelling…" : "Cancel my subscription"}
          </button>
        )}

        <p className="mt-8 text-[13px] text-ink-3">
          Need more AI-assist actions without changing plans? Add-on packs (+100 for $5, +500 for $20) are available on Pro
          and Team. Email hello@principlepitch.com to add one.
        </p>
      </div>
    </Layout>
  );
}
