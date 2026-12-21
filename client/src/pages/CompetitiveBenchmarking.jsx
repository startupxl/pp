import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint, Stat } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { analyzeBenchmark, defaultBenchmark, leaderFor, scoreFor } from "./competitiveBenchmarking/model";

const defaults = (stored) => ({ ...defaultBenchmark(), ...stored });
const TIER = {
  leader: { label: "You lead", tone: "bg-success-tint text-success-ink" },
  parity: { label: "On par", tone: "bg-bg-soft text-ink-2" },
  gap: { label: "Behind", tone: "bg-flag-tint text-flag" },
};
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

export default function CompetitiveBenchmarking() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [rival, setRival] = useState("");
  const [feat, setFeat] = useState({ name: "", ourNote: "", tier: "parity" });

  if (loading || notFound || !data) return <FramePlaceholder tool="competitive_benchmarking" loading={loading} error={error} onRetry={reload} />;

  const axes = Array.isArray(data.axes) ? data.axes : [];
  const competitors = Array.isArray(data.competitors) ? data.competitors : [];
  const features = Array.isArray(data.features) ? data.features : [];
  const scores = data.scores && typeof data.scores === "object" ? data.scores : {};
  const usName = data.us || "Us";
  const a = analyzeBenchmark(data);
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setScore = (axisId, key, v) => update((d) => ({ ...d, scores: { ...(d.scores || {}), [axisId]: { ...(d.scores?.[axisId] || {}), [key]: v } } }));
  const columns = [{ key: "us", name: usName }, ...competitors.map((c, i) => ({ key: c.id, name: c.name, index: i }))];

  return (
    <FrameworkFrame tool="competitive_benchmarking" title={title} saveState={saveState} onRename={rename} onRetry={retry} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
          <AnswerCard label="Areas you lead" value={`${a.leads} of ${axes.length}`} sub={a.summary} className="sm:col-span-2 xl:col-span-1" />
          <Stat label="Biggest gap" value={a.hasContent && a.biggestGap.delta < 0 ? a.biggestGap.axis.label : "None"} sub={a.hasContent && a.biggestGap.delta < 0 ? `${Math.abs(a.biggestGap.delta).toFixed(1)} points behind the average` : "You're level or ahead everywhere"} />
          <Stat label="Features" value={`${a.featureLeads || 0} ahead, ${a.featureGaps || 0} behind`} sub={`of ${features.length} compared`} />
        </div>

        <section aria-labelledby="cb-scores" className={`${card} min-w-0 p-4`}>
          <h2 id="cb-scores" className="mb-1 text-[15px] font-semibold text-ink">Scores, 1 to 5</h2>
          <p className="mb-3 text-[13px] text-ink-3">Score each area as buyers would. The top score in each row is highlighted.</p>
          <div className="relative -mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[480px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-3">
                  <th scope="col" className="py-2 pr-2 font-medium">Area</th>
                  {columns.map((c) => (
                    <th key={c.index ?? "us"} scope="col" className={`px-1 py-2 text-center font-medium ${c.key === "us" ? "text-accent" : ""}`}>
                      <span className="inline-flex items-center gap-1">
                        {c.name}
                        {c.key !== "us" && (
                          <button type="button" aria-label={`Remove ${c.name}`} onClick={() => set({ competitors: competitors.filter((_, j) => j !== c.index) })} className="text-ink-3 hover:text-flag">
                            <Icon name="close" className="text-[14px]" />
                          </button>
                        )}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {axes.map((axis) => {
                  const lead = leaderFor({ ...data, competitors, scores }, axis.id);
                  return (
                    <tr key={axis.id} className="border-b border-line last:border-0">
                      <th scope="row" className="py-2 pr-2 text-left font-medium text-ink">{axis.label}</th>
                      {columns.map((c) => (
                        <td key={c.key} className="px-1 py-1.5 text-center">
                          <select
                            aria-label={`${axis.label}, ${c.name}`}
                            value={scoreFor(scores, axis.id, c.key)}
                            onChange={(e) => setScore(axis.id, c.key, Number(e.target.value))}
                            className={`mono rounded-[8px] border px-2 py-1 text-sm ${lead === c.key ? (c.key === "us" ? "border-success bg-success-tint font-bold text-success-ink" : "border-ink bg-bg-soft font-bold text-ink") : "border-line-2 bg-bg text-ink-2"}`}
                          >
                            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                          </select>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <form
            aria-label="Add a competitor"
            onSubmit={(e) => {
              e.preventDefault();
              if (!rival.trim()) return;
              set({ competitors: [...competitors, { id: `comp${Date.now()}`, name: rival.trim() }] });
              setRival("");
            }}
            className="mt-3 flex flex-wrap gap-2"
          >
            <input aria-label="Competitor name" placeholder="Add a competitor" value={rival} onChange={(e) => setRival(e.target.value)} className={`${field} flex-[1_1_200px]`} />
            <button type="submit" className={btnPrimary}>Add</button>
          </form>
        </section>

        <section aria-labelledby="cb-feat" className={`${card} p-4`}>
          <h2 id="cb-feat" className="mb-3 text-[15px] font-semibold text-ink">Feature comparison</h2>
          {features.length === 0 && <EmptyHint example="“Offline mode: we lead”" className="mb-3">Add a feature buyers ask about and say where you stand.</EmptyHint>}
          <ul className="flex flex-col gap-2">
            {features.map((f, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line px-3 py-2">
                <div className="min-w-0 flex-[1_1_200px]">
                  <p className="text-sm font-semibold text-ink">{f.name}</p>
                  {f.ourNote && <p className="text-xs text-ink-3">{f.ourNote}</p>}
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${(TIER[f.tier] || TIER.parity).tone}`}>{(TIER[f.tier] || TIER.parity).label}</span>
                <button type="button" aria-label={`Remove ${f.name || "feature"}`} onClick={() => set({ features: features.filter((_, j) => j !== i) })} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                  <Icon name="close" className="text-[17px]" />
                </button>
              </li>
            ))}
          </ul>
          <form
            aria-label="Add a feature"
            onSubmit={(e) => {
              e.preventDefault();
              if (!feat.name.trim()) return;
              set({ features: [...features, { id: `feat${Date.now()}`, name: feat.name.trim(), ourNote: feat.ourNote.trim(), tier: feat.tier }] });
              setFeat({ name: "", ourNote: "", tier: "parity" });
            }}
            className="mt-3 flex flex-wrap gap-2"
          >
            <input aria-label="Feature name" placeholder="Feature" value={feat.name} onChange={(e) => setFeat((v) => ({ ...v, name: e.target.value }))} className={`${field} flex-[2_1_160px]`} />
            <input aria-label="Feature note" placeholder="Note (optional)" value={feat.ourNote} onChange={(e) => setFeat((v) => ({ ...v, ourNote: e.target.value }))} className={`${field} flex-[2_1_160px]`} />
            <select aria-label="Where you stand" value={feat.tier} onChange={(e) => setFeat((v) => ({ ...v, tier: e.target.value }))} className={`${field} flex-[1_1_120px]`}>
              {Object.entries(TIER).map(([k, t]) => <option key={k} value={k}>{t.label}</option>)}
            </select>
            <button type="submit" className={btnPrimary}>Add feature</button>
          </form>
        </section>
      </div>
    </FrameworkFrame>
  );
}
