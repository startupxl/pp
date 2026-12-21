import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { AnswerCard, EmptyHint, Stat } from "../components/blocks";
import { card } from "../components/ui";
import { analyzeRisk, sampleRisks, severityFor } from "./riskAssessment/model";

const COACH_ACTIONS = [{ type: "add_risk", label: "Add to the register", payload: '{"description": "the risk", "detail": "one sentence", "likelihood": 1-5, "impact": 1-5, "category": "a short category"}' }];
const SCALE = [1, 2, 3, 4, 5];
const input = "w-full min-w-0 rounded-[8px] border border-transparent bg-transparent px-1.5 py-1 text-sm text-ink placeholder:text-ink-3 hover:border-line-2 focus:border-accent focus:bg-bg focus:outline-none";
const defaults = (stored) => ({ ...stored, risks: Array.isArray(stored.risks) ? stored.risks : sampleRisks() });
const cellTone = (score) => (score >= 20 ? "bg-flag/25" : score >= 12 ? "bg-flag-tint" : score >= 6 ? "bg-warn-tint" : "bg-bg-soft");
const clamp5 = (v) => Math.max(1, Math.min(5, Math.round(Number(v) || 3)));

export default function RiskAssessment() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="risk_assessment" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeRisk(data);
  const list = data.risks;
  const setList = (next) => update((d) => ({ ...d, risks: next }));
  const setAt = (i, patch) => setList(list.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const addRisk = (patch = {}) => setList([...list, { id: `r${Date.now()}`, description: "", detail: "", likelihood: 3, impact: 3, mitigation: 0, owner: "", category: "", ...patch }]);

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type !== "add_risk") return false;
    const description = coachText(p.description);
    const likelihood = coachNumber(p.likelihood, 3);
    const impact = coachNumber(p.impact, 3);
    if (!description || likelihood === null || impact === null) return false;
    addRisk({ description, detail: coachText(p.detail), likelihood: clamp5(likelihood), impact: clamp5(impact), category: coachText(p.category) });
    return true;
  }

  const inCell = (l, i) => a.risks.filter((r) => Number(r.likelihood) === l && Number(r.impact) === i);

  return (
    <FrameworkFrame tool="risk_assessment" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <AnswerCard label="Top risk" className="sm:col-span-2 xl:col-span-1">
            <p className="text-xl font-extrabold leading-snug tracking-[-0.02em]">{a.topRisk ? a.topRisk.description || "Untitled risk" : "None yet"}</p>
            <p className="mt-0.5 text-xs text-line-2">
              {a.topRisk ? `${a.topRisk.severity.label}, scores ${a.topRisk.score} of 25. ${a.topRisk.owner ? `Owned by ${a.topRisk.owner}.` : "No owner yet."}` : "Add the events that could hurt the plan."}
            </p>
          </AnswerCard>
          <Stat label="Critical risks" value={a.criticalCount} sub="score 20 or more" />
          <Stat label="Average mitigation" value={`${Math.round(a.avgMitigation)}%`} sub="across all risks" />
          <Stat label="Most exposed area" value={a.topCategory || "—"} sub={a.topCategory ? `${a.concentration}% of total risk` : "Add categories"} />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <section aria-labelledby="ra-heat" className={`${card} p-4`}>
            <h2 id="ra-heat" className="mb-3 text-[15px] font-semibold text-ink">Heat map</h2>
            <table className="w-full table-fixed border-separate border-spacing-1 text-center text-xs">
              <caption className="sr-only">Number of risks by likelihood and impact</caption>
              <tbody>
                {[...SCALE].reverse().map((imp) => (
                  <tr key={imp}>
                    <th scope="row" className="w-14 text-right font-normal text-ink-3">{imp === 5 ? "Impact 5" : imp}</th>
                    {SCALE.map((l) => {
                      const here = inCell(l, imp);
                      return (
                        <td
                          key={l}
                          aria-label={`Likelihood ${l}, impact ${imp}: ${here.length} ${here.length === 1 ? "risk" : "risks"}${here.length ? ` (${here.map((r) => r.description || "untitled").join(", ")})` : ""}`}
                          title={here.map((r) => r.description).join("\n")}
                          className={`h-11 rounded-[8px] ${cellTone(l * imp)} ${here.length ? "font-bold text-ink" : "text-transparent"}`}
                        >
                          {here.length || "·"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <td />
                  {SCALE.map((l) => (
                    <th key={l} scope="col" className="font-normal text-ink-3">{l}</th>
                  ))}
                </tr>
              </tbody>
            </table>
            <p className="mt-1 text-right text-xs text-ink-3">Likelihood →</p>
          </section>

          <section aria-labelledby="ra-register" className={`${card} min-w-0 p-4`}>
            <h2 id="ra-register" className="mb-3 text-[15px] font-semibold text-ink">Risk register <span className="text-[13px] font-normal text-ink-3">highest first</span></h2>
            {list.length === 0 && <EmptyHint example="“Partner bank delays approval by 6 weeks”" className="mb-3">Add an event that could happen and would hurt the plan.</EmptyHint>}
            {list.length > 0 && (
              <div className="relative -mx-4 overflow-x-auto px-4">
                <table className="w-full min-w-[760px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-ink-3">
                      <th scope="col" className="py-2 pr-2 font-medium">Risk</th>
                      <th scope="col" className="px-1 py-2 font-medium">Likelihood</th>
                      <th scope="col" className="px-1 py-2 font-medium">Impact</th>
                      <th scope="col" className="px-1 py-2 font-medium">Score</th>
                      <th scope="col" className="px-1 py-2 font-medium">Mitigated</th>
                      <th scope="col" className="px-1 py-2 font-medium">Owner</th>
                      <th scope="col"><span className="sr-only">Remove</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.sorted.map((r) => {
                      const name = r.description || "untitled risk";
                      const sev = severityFor(r.score);
                      return (
                        <tr key={r.index} className="border-b border-line align-top last:border-0">
                          <td className="py-1.5 pr-2">
                            <input aria-label={`Risk, ${name}`} value={r.description || ""} placeholder="What could happen?" onChange={(e) => setAt(r.index, { description: e.target.value })} className={`${input} font-semibold`} />
                            <input aria-label={`Category, ${name}`} value={r.category || ""} placeholder="Category" onChange={(e) => setAt(r.index, { category: e.target.value })} className={`${input} text-xs text-ink-3`} />
                          </td>
                          {["likelihood", "impact"].map((k) => (
                            <td key={k} className="px-1 py-1.5">
                              <select aria-label={`${k === "likelihood" ? "Likelihood" : "Impact"}, ${name}`} value={Number(r[k]) || 1} onChange={(e) => setAt(r.index, { [k]: Number(e.target.value) })} className="rounded-[8px] border border-line-2 bg-bg px-2 py-1 text-sm text-ink">
                                {SCALE.map((n) => <option key={n} value={n}>{n}</option>)}
                              </select>
                            </td>
                          ))}
                          <td className="px-1 py-1.5">
                            <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${sev.tone}`}><span className="mono">{r.score}</span> {sev.label}</span>
                          </td>
                          <td className="px-1 py-1.5">
                            <div className="flex items-center gap-2">
                              <input type="range" min="0" max="100" step="5" aria-label={`Mitigated, ${name}`} value={Number(r.mitigation) || 0} onChange={(e) => setAt(r.index, { mitigation: Number(e.target.value) })} className="w-24 accent-[var(--color-accent)]" />
                              <span className="mono w-9 text-xs text-ink-2">{Number(r.mitigation) || 0}%</span>
                            </div>
                          </td>
                          <td className="px-1 py-1.5">
                            <input aria-label={`Owner, ${name}`} value={r.owner || ""} placeholder="Who?" onChange={(e) => setAt(r.index, { owner: e.target.value })} className={`${input} w-28`} />
                          </td>
                          <td className="py-1.5 pl-1">
                            <button type="button" aria-label={`Remove ${name}`} onClick={() => setList(list.filter((_, j) => j !== r.index))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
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
            <button type="button" onClick={() => addRisk()} className="mt-2 inline-flex items-center gap-1.5 rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint">
              <Icon name="add" className="text-[18px]" /> Add a risk
            </button>
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
