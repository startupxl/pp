import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { AnswerCard, EmptyHint, NumberField, PlotGrid, Stat } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { ORDER, ZONES, classify, formatRevenue, fromPlot, revenueShares, toPlot } from "./geMckinsey/model";

const COACH_ACTIONS = [{ type: "add_unit", label: "Add this unit", payload: '{"name": "the business unit", "revenue": "yearly revenue as a number"}' }];
const DOT = { invest: "bg-success", selectivity: "bg-warn", harvest: "bg-flag" };
const TONE = { invest: "bg-success-tint text-success-ink", selectivity: "bg-warn-tint text-warn", harvest: "bg-flag-tint text-flag" };
// Cell labels in plot order: rows top to bottom, columns left (weak) to right (strong).
const CELLS = ["Selective", "Invest / grow", "Invest / grow", "Harvest / divest", "Selective", "Invest / grow", "Harvest / divest", "Harvest / divest", "Selective"];
const clamp = (v) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));

export default function GeMcKinsey() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [name, setName] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="ge_mckinsey" loading={loading} error={error} onRetry={reload} />;

  const list = Array.isArray(data.bubbles) ? data.bubbles : [];
  const shares = revenueShares(list);
  const maxRev = Math.max(1, ...list.map((b) => Number(b.revenue) || 0));
  const setList = (next) => update((d) => ({ ...d, bubbles: next }));
  const setAt = (i, patch) => setList(list.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const addUnit = (n, revenue = 500) => setList([...list, { id: `b${Date.now()}`, name: n, revenue, x: 50, y: 50 }]);

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type !== "add_unit") return false;
    const name = coachText(p.name);
    const revenue = coachNumber(p.revenue, 500);
    if (!name || revenue === null) return false;
    addUnit(name, revenue > 0 ? revenue : 500);
    return true;
  }

  return (
    <FrameworkFrame tool="ge_mckinsey" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <AnswerCard label="Revenue in invest / grow" value={`${shares.invest}%`} sub={`of ${formatRevenue(shares.total)} a year`} />
          <Stat label="Revenue in selective" value={`${shares.selectivity}%`} sub="invest with care" />
          <Stat label="Revenue in harvest / divest" value={`${shares.harvest}%`} sub="take cash, spend little" />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section aria-labelledby="ge-grid" className={`${card} p-4`}>
            <h2 id="ge-grid" className="mb-1 text-[15px] font-semibold text-ink">The nine-box grid</h2>
            <p className="mb-3 text-[13px] text-ink-3">Bubble size is revenue. Drag a unit, or select one and use the arrow keys.</p>
            <PlotGrid
              label="GE-McKinsey grid"
              cells={3}
              cellLabels={CELLS}
              items={list.map((b) => ({ ...b, ...toPlot(b) }))}
              itemLabel={(b) => b.name || "Unnamed"}
              itemSize={(b) => 16 + Math.sqrt((Number(b.revenue) || 0) / maxRev) * 36}
              itemClass={(b) => `${DOT[classify(100 - b.x, 100 - b.y)]} opacity-90`}
              onMove={(i, p) => setAt(i, fromPlot(p))}
              xLabel="Competitive strength"
              yLabel="Market attractiveness"
            />
          </section>

          <section aria-labelledby="ge-units" className={`${card} min-w-0 p-4`}>
            <h2 id="ge-units" className="mb-3 text-[15px] font-semibold text-ink">Business units</h2>
            {list.length === 0 && <EmptyHint example="“Smart ovens, $4.2M a year”" className="mb-3">Add each product line or business unit you want to compare.</EmptyHint>}
            {list.length > 0 && (
              <div className="relative -mx-4 overflow-x-auto px-4">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-3">
                      <th scope="col" className="py-2 pr-2 font-medium">Unit</th>
                      <th scope="col" className="px-1 py-2 font-medium">Revenue a year</th>
                      <th scope="col" className="px-1 py-2 font-medium">Strength</th>
                      <th scope="col" className="px-1 py-2 font-medium">Attractiveness</th>
                      <th scope="col" className="px-1 py-2 font-medium">Call</th>
                      <th scope="col"><span className="sr-only">Remove</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((b, i) => {
                      const zone = classify(b.x, b.y);
                      const p = toPlot(b);
                      const n = b.name || "unnamed unit";
                      return (
                        <tr key={i} className="border-b border-line align-top last:border-0">
                          <th scope="row" className="py-2 pr-2 text-left font-normal">
                            <span className="block font-semibold text-ink">{b.name || "Unnamed"}</span>
                            <span className="block text-xs text-ink-3">{ZONES[zone].advice(b.name || "this unit")}</span>
                          </th>
                          <td className="px-1 py-2"><NumberField label={`Revenue, ${n}`} prefix="$" suffix="K" value={b.revenue} onChange={(v) => setAt(i, { revenue: v })} className="w-28" /></td>
                          <td className="px-1 py-2"><NumberField label={`Strength, ${n}`} value={Math.round(p.x)} min={0} max={100} onChange={(v) => setAt(i, { x: 100 - clamp(v) })} className="w-20" /></td>
                          <td className="px-1 py-2"><NumberField label={`Attractiveness, ${n}`} value={Math.round(p.y)} min={0} max={100} onChange={(v) => setAt(i, { y: 100 - clamp(v) })} className="w-20" /></td>
                          <td className="px-1 py-2"><span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[zone]}`}>{ZONES[zone].label}</span></td>
                          <td className="py-2 pl-1">
                            <button type="button" aria-label={`Remove ${n}`} onClick={() => setList(list.filter((_, j) => j !== i))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                              <Icon name="close" className="text-[17px]" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <form
              aria-label="Add a business unit"
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return;
                addUnit(name.trim());
                setName("");
              }}
              className="mt-3 flex flex-wrap gap-2"
            >
              <input aria-label="Unit name" placeholder="Unit or product line" value={name} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-[1_1_200px] rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none" />
              <button type="submit" className={btnPrimary}>Add unit</button>
            </form>
            <p className="mt-3 text-xs text-ink-3">
              {ORDER.map((z) => `${ZONES[z].label}: ${list.filter((b) => classify(b.x, b.y) === z).length}`).join(". ")}.
            </p>
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
