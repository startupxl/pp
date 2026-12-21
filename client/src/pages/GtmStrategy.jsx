import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint, NumberField, Stat } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { STATUS, analyzeGtm, sampleGtm } from "./gtmStrategy/model";

const defaults = (stored) => ({ ...sampleGtm(), ...stored });
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const pct = (v) => (v === null ? "—" : `${v.toFixed(v < 10 ? 1 : 0)}%`);

export default function GtmStrategy() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [icp, setIcp] = useState({ name: "", industry: "", size: "" });

  if (loading || notFound || !data) return <FramePlaceholder tool="gtm_strategy" loading={loading} error={error} onRetry={reload} />;

  const stages = Array.isArray(data.funnelStages) ? data.funnelStages : [];
  const checklist = Array.isArray(data.checklist) ? data.checklist : [];
  const icps = Array.isArray(data.icps) ? data.icps : [];
  const a = analyzeGtm(data);
  const top = Math.max(1, ...stages.map((s) => Number(s.count) || 0));
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const b = a.bottleneck;

  return (
    <FrameworkFrame tool="gtm_strategy" title={title} saveState={saveState} onRename={rename} onRetry={retry} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
          <AnswerCard
            label="Biggest drop"
            value={b ? `${b.from?.label} to ${b.label}` : "—"}
            sub={b ? `Only ${pct(b.conversion)} move on. Fix this step first.` : "Add funnel counts to find where buyers drop out."}
            className="sm:col-span-2 xl:col-span-1"
            valueClassName="text-[26px]"
          />
          <Stat label="Lead to customer" value={a.overallConversion > 0 ? `${a.overallConversion.toFixed(2)}%` : "—"} sub="of leads become customers" />
          <Stat label="Launch checklist" value={`${a.checklistDone} of ${a.checklistTotal}`} sub="tasks done" />
        </div>

        <section aria-labelledby="gtm-funnel" className={`${card} p-4`}>
          <h2 id="gtm-funnel" className="mb-1 text-[15px] font-semibold text-ink">Funnel, last full month</h2>
          <p className="mb-3 text-[13px] text-ink-3">Enter how many reached each stage. The share that moved on shows on the right.</p>
          <ol className="flex flex-col gap-2">
            {a.withConversion.map((s) => {
              const w = Math.max(4, ((Number(s.count) || 0) / top) * 100);
              const worst = b && b.index === s.index;
              return (
                <li key={s.index} className="grid grid-cols-[minmax(84px,120px)_minmax(0,1fr)_104px_56px] items-center gap-2 text-sm">
                  <span className="truncate font-medium text-ink">{s.label}</span>
                  <span className="h-6 rounded-[6px] bg-bg-soft" aria-hidden="true">
                    <span className={`block h-full rounded-[6px] ${worst ? "bg-flag" : "bg-accent"}`} style={{ width: `${w}%`, opacity: 1 - s.index * 0.12 }} />
                  </span>
                  <NumberField label={`Count, ${s.label}`} value={s.count ?? 0} min={0} onChange={(v) => set({ funnelStages: stages.map((x, j) => (j === s.index ? { ...x, count: v } : x)) })} />
                  <span className={`mono text-right text-xs ${worst ? "font-bold text-flag" : "text-ink-3"}`}>{s.index === 0 ? "" : pct(s.conversion)}</span>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section aria-labelledby="gtm-icp" className={`${card} p-4`}>
            <h2 id="gtm-icp" className="mb-3 text-[15px] font-semibold text-ink">Ideal customers</h2>
            {icps.length === 0 && <EmptyHint example="“People ops lead, logistics, 200–1,000 staff”" className="mb-2">Describe who you sell to, narrowly enough to build a list.</EmptyHint>}
            <ul className="flex flex-col gap-2">
              {icps.map((x, i) => (
                <li key={i} className="flex items-start gap-2 rounded-[10px] border border-line px-2.5 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{x.name}</p>
                    <p className="text-xs text-ink-3">{[x.industry, x.size].filter(Boolean).join(", ")}</p>
                  </div>
                  <button type="button" aria-label={`Remove ${x.name}`} onClick={() => set({ icps: icps.filter((_, j) => j !== i) })} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                    <Icon name="close" className="text-[17px]" />
                  </button>
                </li>
              ))}
            </ul>
            <form
              aria-label="Add an ideal customer"
              onSubmit={(e) => {
                e.preventDefault();
                if (!icp.name.trim()) return;
                set({ icps: [...icps, { id: `icp${Date.now()}`, ...icp, name: icp.name.trim() }] });
                setIcp({ name: "", industry: "", size: "" });
              }}
              className="mt-2 flex flex-wrap gap-2"
            >
              <input aria-label="Who they are" value={icp.name} onChange={(e) => setIcp((v) => ({ ...v, name: e.target.value }))} placeholder="Who (role)" className={`${field} flex-[2_1_140px]`} />
              <input aria-label="Industry" value={icp.industry} onChange={(e) => setIcp((v) => ({ ...v, industry: e.target.value }))} placeholder="Industry" className={`${field} flex-[1_1_110px]`} />
              <input aria-label="Company size" value={icp.size} onChange={(e) => setIcp((v) => ({ ...v, size: e.target.value }))} placeholder="Size" className={`${field} flex-[1_1_90px]`} />
              <button type="submit" className={btnPrimary}>Add</button>
            </form>
          </section>

          <section aria-labelledby="gtm-check" className={`${card} p-4`}>
            <h2 id="gtm-check" className="mb-1 text-[15px] font-semibold text-ink">Launch checklist</h2>
            <p className="mb-3 text-[13px] text-ink-3">Select a task to move it to the next status.</p>
            <ul className="flex flex-col gap-2">
              {checklist.map((c, i) => {
                const st = STATUS[c.status] || STATUS.pending;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => set({ checklist: checklist.map((x, j) => (j === i ? { ...x, status: st.next, progress: st.next === "done" ? 100 : x.progress } : x)) })}
                      className="flex w-full items-center gap-3 rounded-[10px] border border-line px-3 py-2 text-left hover:border-line-2"
                    >
                      <Icon name={c.status === "done" ? "check_circle" : c.status === "in_progress" ? "timelapse" : "radio_button_unchecked"} className={`text-[20px] ${c.status === "done" ? "text-success-ink" : c.status === "in_progress" ? "text-accent" : "text-ink-3"}`} />
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm ${c.status === "done" ? "text-ink-2" : "text-ink"}`}>{c.label}</span>
                        <span className="block text-xs text-ink-3">{st.label}{c.status === "in_progress" ? `, ${Number(c.progress) || 0}%` : ""}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
