import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api";
import { LEGAL_LINKS } from "../legal";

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
    blurb: "For sales, consulting, and leadership teams working together.",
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
        .then(() => {
          setMessage("Your subscription is confirmed. Thanks for upgrading!");
          setSearchParams({}, { replace: true });
          refresh().catch(() => {});
        })
        .catch((err) => setMessage(err.message || "Could not confirm the subscription."));
    } else if (searchParams.get("cancelled")) {
      setMessage("Checkout was cancelled — no changes were made.");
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

  return (
    <Layout>
      <div className="max-w-[1000px] mx-auto px-8 py-10">
        <h1 className="text-2xl font-bold text-primary mb-1">Plan & billing</h1>
        <p className="text-sm text-on-surface-variant mb-6">
          Every plan includes the full deterministic scoring engine. The AI coach and AI-assist actions come
          with Pro and Team, with allowances that reset each calendar month.
        </p>

        {!billingConfigured && (
          <div className="mb-6 p-4 rounded-lg bg-primary-container/20 border border-primary/20 text-sm text-primary">
            Billing isn't fully configured yet — checkout is temporarily unavailable. Contact support if
            you'd like to upgrade in the meantime.
          </div>
        )}
        {message && (
          <div className="mb-6 p-4 rounded-lg bg-secondary-container/30 border border-secondary/20 text-sm text-on-surface">
            {message}
          </div>
        )}

        {cancelledUntil && (
          <div className="mb-6 p-4 rounded-lg bg-surface-container-low border border-outline-variant text-sm text-on-surface">
            Your {currentPlan === "team" ? "Team" : "Pro"} plan is cancelled. You keep it until {cancelledUntil}, then
            your account moves to Free. You won&apos;t be charged again.
          </div>
        )}

        {usage && usage.aiIncluded !== false && (
          <div className="mb-8 bg-white rounded-2xl border border-outline-variant shadow-sm p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-primary">This month's AI-assist usage</h3>
              <span className="text-xs font-semibold uppercase text-secondary">{currentPlan}</span>
            </div>
            {usage.unlimited ? (
              <p className="text-sm text-on-surface-variant">Unlimited (Enterprise)</p>
            ) : (
              <>
                <div className="w-full h-2 rounded-full bg-surface-container-low overflow-hidden mb-1">
                  <div
                    className="h-full bg-secondary"
                    style={{
                      width: `${Math.min(100, (usage.used / (usage.monthlyActions + usage.addonBalance || 1)) * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-xs text-on-surface-variant">
                  {usage.used} of {usage.monthlyActions + usage.addonBalance} actions used
                  {usage.addonBalance ? ` (includes ${usage.addonBalance} add-on)` : ""}
                </p>
              </>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {PLANS.map((p) => {
            const isCurrent = currentPlan === p.key && (p.key === "free" || paidPlanActive);
            return (
              <div
                key={p.key}
                className={`rounded-2xl border p-6 flex flex-col ${
                  p.featured ? "border-secondary shadow-[0_12px_30px_rgba(0,105,112,0.15)]" : "border-outline-variant"
                }`}
              >
                <h3 className="font-bold text-primary mb-1">{p.name}</h3>
                <p className="text-2xl font-extrabold text-primary mb-2">{p.price}</p>
                <p className="text-xs text-on-surface-variant mb-4">{p.blurb}</p>
                <p className="text-sm flex items-center gap-1.5 mb-6">
                  <Icon name="smart_toy" className="text-secondary text-[18px]" />
                  {p.actions ? `AI coach + ${p.actions} AI-assist actions / month` : "No AI features"}
                </p>
                <div className="mt-auto">
                  {isCurrent ? (
                    <span className="block text-center text-xs font-semibold uppercase text-secondary py-2.5">
                      {cancelledUntil && p.key !== "free" ? `Current plan, ends ${cancelledUntil}` : "Current plan"}
                    </span>
                  ) : p.key === "free" ? (
                    <span className="block text-center text-xs text-on-surface-variant py-2.5">
                      Default tier
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSubscribe(p.key)}
                      disabled={!billingConfigured || busyPlan === p.key || paidPlanActive}
                      className="w-full py-2.5 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-50"
                    >
                      {busyPlan === p.key ? "Redirecting…" : `Get ${p.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mb-6 p-4 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface-variant leading-relaxed">
          <p className="mb-1">
            <span className="font-semibold text-on-surface">How paid plans work.</span> Prices are in US dollars. You pay
            through PayPal, which shows the total, including any tax, before you confirm. Your plan renews automatically
            each month until you cancel.
          </p>
          <p>
            You can cancel here at any time. You keep your plan until the end of the period you&apos;ve paid for, and
            you won&apos;t be charged again. See our{" "}
            <a href={LEGAL_LINKS.terms} target="_blank" rel="noopener" className="underline">Terms of Service</a> and{" "}
            <a href={LEGAL_LINKS.refunds} target="_blank" rel="noopener" className="underline">Refund & Cancellation Policy</a>.
          </p>
        </div>

        {currentPlan !== "free" && status?.status === "active" && (
          <button
            onClick={handleCancel}
            disabled={busyPlan === "cancel"}
            className="text-sm font-semibold text-error hover:underline"
          >
            {busyPlan === "cancel" ? "Cancelling…" : "Cancel my subscription"}
          </button>
        )}

        <p className="text-xs text-on-surface-variant mt-8">
          Need more AI-assist actions without upgrading tiers? Add-on packs (+100 for $5, +500 for $20)
          are available on Pro and Team — contact support to add one to your account.
        </p>
      </div>
    </Layout>
  );
}
