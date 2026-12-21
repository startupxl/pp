import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint, NumberField } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { money } from "./burnRate/format";
import { analyzePricing, samplePricing } from "./pricingPackaging/model";

const defaults = (stored) => ({ ...samplePricing(), ...stored });
const SHARE = ["bg-ink", "bg-accent", "bg-glow-1", "bg-glow-2", "bg-glow-3"];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function Has({ on, label, onClick }) {
  const icon = <Icon name={on ? "check_circle" : "remove"} className={`text-[18px] ${on ? "text-success-ink" : "text-ink-3"}`} />;
  if (!onClick) return <span role="img" aria-label={`${label}: ${on ? "yes" : "no"}`} className="inline-grid place-items-center">{icon}</span>;
  return (
    <button type="button" aria-pressed={Boolean(on)} aria-label={label} onClick={onClick} className="inline-grid h-8 w-8 place-items-center rounded-full hover:bg-bg-soft">
      {icon}
    </button>
  );
}

export default function PricingPackaging() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [tierName, setTierName] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="pricing_packaging" loading={loading} error={error} onRetry={reload} />;

  const tiers = Array.isArray(data.tiers) ? data.tiers : [];
  const competitors = Array.isArray(data.competitors) ? data.competitors : [];
  const featureList = Array.isArray(data.featureList) ? data.featureList : [];
  const ours = data.ourFeatures && typeof data.ourFeatures === "object" ? data.ourFeatures : {};
  const a = analyzePricing(data);
  const setTier = (i, patch) => update((d) => ({ ...d, tiers: d.tiers.map((t, j) => (j === i ? { ...t, ...patch } : t)) }));

  return (
    <FrameworkFrame tool="pricing_packaging" title={title} saveState={saveState} onRename={rename} onRetry={retry} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Recurring revenue"
          value={`${money(a.totalMrr)} a month`}
          sub={a.dominantTier && a.totalArr > 0 ? `${money(a.totalArr)} a year. ${a.dominantTier.name || "One tier"} brings ${Math.round(a.dominantTier.sharePct)}% of it.` : "Add prices and customer counts to see revenue by tier."}
        >
          {a.totalArr > 0 && (
            <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
              {a.tierShare.map((t, i) => <span key={i} className={`${["bg-white", "bg-glow-1", "bg-glow-2", "bg-glow-3"][i % 4]}`} style={{ width: `${t.sharePct}%` }} />)}
            </div>
          )}
        </AnswerCard>

        <section aria-labelledby="pp-tiers">
          <h2 id="pp-tiers" className="mb-2 text-[15px] font-semibold text-ink">Your plans</h2>
          {tiers.length === 0 && <EmptyHint example="“Team, $45 a month, 800 customers”" className="mb-2">Add each plan you sell.</EmptyHint>}
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {a.tierShare.map((t) => {
              const n = t.name || "plan";
              return (
                <li key={t.index} className={`${card} flex flex-col gap-2 p-4 ${a.dominantTier?.index === t.index && a.totalArr > 0 ? "border-accent" : ""}`}>
                  <div className="flex items-center gap-2">
                    <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${SHARE[t.index % SHARE.length]}`} />
                    <input aria-label={`Plan name, ${n}`} value={t.name || ""} onChange={(e) => setTier(t.index, { name: e.target.value })} className="min-w-0 flex-1 rounded-[8px] border border-transparent bg-transparent px-1 text-[15px] font-semibold text-ink hover:border-line-2 focus:border-accent focus:outline-none" />
                    <button type="button" aria-label={`Remove ${n}`} onClick={() => update((d) => ({ ...d, tiers: d.tiers.filter((_, j) => j !== t.index) }))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1 text-xs text-ink-3">Price a month<NumberField label={`Price a month, ${n}`} prefix="$" value={t.price ?? ""} onChange={(v) => setTier(t.index, { price: v })} min={0} /></label>
                    <label className="flex flex-col gap-1 text-xs text-ink-3">Customers<NumberField label={`Customers, ${n}`} value={t.users ?? ""} onChange={(v) => setTier(t.index, { users: v })} min={0} /></label>
                  </div>
                  <p className="text-xs text-ink-3"><span className="mono text-ink-2">{money(t.mrr)}</span> a month, {Math.round(t.sharePct)}% of revenue</p>
                </li>
              );
            })}
          </ul>
          <form
            aria-label="Add a plan"
            onSubmit={(e) => {
              e.preventDefault();
              if (!tierName.trim()) return;
              update((d) => ({ ...d, tiers: [...(d.tiers || []), { id: `tier${Date.now()}`, name: tierName.trim(), price: 0, users: 0 }] }));
              setTierName("");
            }}
            className="mt-3 flex flex-wrap gap-2"
          >
            <input aria-label="New plan name" placeholder="Add a plan" value={tierName} onChange={(e) => setTierName(e.target.value)} className={`${field} flex-[1_1_200px]`} />
            <button type="submit" className={btnPrimary}>Add plan</button>
          </form>
        </section>

        {featureList.length > 0 && (
          <section aria-labelledby="pp-feat" className={`${card} min-w-0 p-4`}>
            <h2 id="pp-feat" className="mb-3 text-[15px] font-semibold text-ink">Features against competitors</h2>
            <div className="relative -mx-4 overflow-x-auto px-4">
              <table className="w-full min-w-[420px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-3">
                    <th scope="col" className="py-2 pr-2 font-medium">Feature</th>
                    <th scope="col" className="px-1 py-2 text-center font-medium text-accent">You</th>
                    {competitors.map((c, i) => <th key={i} scope="col" className="px-1 py-2 text-center font-medium">{c.name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {featureList.map((f) => (
                    <tr key={f} className="border-b border-line last:border-0">
                      <th scope="row" className="py-1.5 pr-2 text-left font-medium text-ink">{f}</th>
                      <td className="px-1 py-1.5 text-center">
                        <Has on={ours[f]} label={`We have ${f}`} onClick={() => update((d) => ({ ...d, ourFeatures: { ...(d.ourFeatures || {}), [f]: !(d.ourFeatures || {})[f] } }))} />
                      </td>
                      {competitors.map((c, i) => (
                        <td key={i} className="px-1 py-1.5 text-center"><Has on={c.features?.[f]} label={`${c.name} has ${f}`} /></td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </FrameworkFrame>
  );
}
