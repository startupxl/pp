import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { QUADRANTS, STRATEGY_OPTIONS, analyzeStrategy, quadrantForStrategy } from "./porter/model";

const COACH_ACTIONS = [{ type: "set_quadrant", label: "Add to this quadrant", payload: `{"quadrant": one of ${JSON.stringify(QUADRANTS.map((q) => q.key))}, "text": "the text to add"}` }];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

export default function Porter() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [draft, setDraft] = useState({ name: "", strategy: STRATEGY_OPTIONS[0] });

  if (loading || notFound || !data) return <FramePlaceholder tool="porter" loading={loading} error={error} onRetry={reload} />;

  const quadrants = data.quadrants && typeof data.quadrants === "object" ? data.quadrants : {};
  const competitors = Array.isArray(data.competitors) ? data.competitors : [];
  const a = analyzeStrategy(quadrants);
  const setQuadrant = (key, value) => update((d) => ({ ...d, quadrants: { ...(d.quadrants || {}), [key]: value } }));
  const setCompetitors = (next) => update((d) => ({ ...d, competitors: next }));
  const unclear = competitors.map((c, i) => [c, i]).filter(([c]) => !quadrantForStrategy(c.strategy));

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    const text = String(p.text || "").trim();
    if (s.action?.type !== "set_quadrant" || !QUADRANTS.some((q) => q.key === p.quadrant) || !text) return false;
    const cur = quadrants[p.quadrant] || "";
    setQuadrant(p.quadrant, cur ? `${cur}\n${text}` : text);
    return true;
  }

  function Chip({ c, i }) {
    return (
      <li className="inline-flex items-center gap-1 rounded-full border border-line bg-bg-soft py-0.5 pl-2.5 pr-1 text-xs text-ink-2">
        {c.name}
        <button type="button" aria-label={`Remove ${c.name}`} onClick={() => setCompetitors(competitors.filter((_, j) => j !== i))} className="grid h-5 w-5 place-items-center rounded-full text-ink-3 hover:text-flag">
          <Icon name="close" className="text-[14px]" />
        </button>
      </li>
    );
  }

  return (
    <FrameworkFrame tool="porter" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_1.4fr]">
          <AnswerCard
            label="Where your thinking leans"
            value={a.hasContent ? a.leaning : "Not yet"}
            sub={a.hasContent ? `${a.leaningPct}% of what you've written is about ${a.leaning.toLowerCase()}.${a.stuckInMiddle ? " Risk of being stuck in the middle." : ""}` : "Write in at least one quadrant."}
          />
          <section aria-labelledby="po-next" className={`${card} p-4`}>
            <h2 id="po-next" className="mb-1.5 text-[15px] font-semibold text-ink">What to check</h2>
            <ul className="flex flex-col gap-1.5 text-sm text-ink-2">
              {a.advice.map((t) => (
                <li key={t} className="flex gap-2"><Icon name={/stuck/.test(t) ? "warning" : "arrow_forward"} className={`mt-0.5 text-[16px] ${/stuck/.test(t) ? "text-warn" : "text-accent"}`} />{t}</li>
              ))}
            </ul>
          </section>
        </div>

        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1">
          <span />
          <div className="hidden grid-cols-2 gap-3 text-center text-xs font-medium text-ink-3 md:grid">
            <span>Win on lowest cost</span>
            <span>Win by being different</span>
          </div>
          <div className="hidden flex-col justify-around text-xs font-medium text-ink-3 [writing-mode:vertical-rl] rotate-180 md:flex">
            <span>One niche</span>
            <span>Whole market</span>
          </div>
          <div className="col-span-2 grid gap-3 md:col-span-1 md:grid-cols-2">
            {QUADRANTS.map((q) => {
              const here = competitors.map((c, i) => [c, i]).filter(([c]) => quadrantForStrategy(c.strategy) === q.key);
              return (
                <section key={q.key} aria-label={q.title} className={`${card} flex flex-col gap-2 p-4`}>
                  <div>
                    <h2 className="text-[15px] font-semibold text-ink">{q.title}</h2>
                    <p className="text-xs text-ink-3">{q.scope}, {q.basis.toLowerCase()}</p>
                  </div>
                  <textarea aria-label={q.title} value={quadrants[q.key] || ""} onChange={(e) => setQuadrant(q.key, e.target.value)} placeholder={q.placeholder} rows={3} className={`${field} resize-y`} />
                  {here.length > 0 && (
                    <ul aria-label={`Competitors in ${q.title.toLowerCase()}`} className="flex flex-wrap gap-1.5">
                      {here.map(([c, i]) => <Chip key={i} c={c} i={i} />)}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        <section aria-labelledby="po-comp" className={`${card} p-4`}>
          <h2 id="po-comp" className="mb-2 text-[15px] font-semibold text-ink">Competitors</h2>
          {unclear.length > 0 && (
            <div className="mb-3">
              <p className="mb-1 text-[13px] text-ink-3">No clear strategy (stuck in the middle):</p>
              <ul className="flex flex-wrap gap-1.5">{unclear.map(([c, i]) => <Chip key={i} c={c} i={i} />)}</ul>
            </div>
          )}
          <form
            aria-label="Add a competitor"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.name.trim()) return;
              setCompetitors([...competitors, { id: `c${Date.now()}`, name: draft.name.trim(), strategy: draft.strategy }]);
              setDraft({ name: "", strategy: STRATEGY_OPTIONS[0] });
            }}
            className="flex flex-wrap gap-2"
          >
            <input aria-label="Competitor name" placeholder="Competitor" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} className={`${field} flex-[2_1_180px]`} />
            <select aria-label="Competitor strategy" value={draft.strategy} onChange={(e) => setDraft((d) => ({ ...d, strategy: e.target.value }))} className={`${field} flex-[1_1_160px]`}>
              {STRATEGY_OPTIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
            <button type="submit" className={btnPrimary}>Add competitor</button>
          </form>
        </section>
      </div>
    </FrameworkFrame>
  );
}
