import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { AnswerCard, ProgressField, NumberField, EmptyHint } from "../components/blocks";
import { btn, btnSm, card } from "../components/ui";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { SCORE_META, analyzeAudit, scoreOf, withDefaults } from "./communicationAudit/model";

const COACH_ACTIONS = [
  { type: "add_term", label: "Track this phrase", payload: '{"term": "the overused phrase", "count": 1}' },
  { type: "add_rewrite", label: "Add this rewrite", payload: '{"original": "the wording now", "rewrite": "the better wording"}' },
];

const field = "min-w-0 rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function AddPhrase({ onAdd }) {
  const [term, setTerm] = useState("");
  const [count, setCount] = useState(1);
  return (
    <form
      aria-label="Add a repeated phrase"
      onSubmit={(e) => {
        e.preventDefault();
        if (!term.trim()) return;
        onAdd(term.trim(), Math.max(1, Number(count) || 1));
        setTerm("");
        setCount(1);
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <input aria-label="Phrase" placeholder="e.g. seamless" value={term} onChange={(e) => setTerm(e.target.value)} className={`${field} flex-1 basis-40`} />
      <NumberField label="Times used" value={count} onChange={setCount} min={1} suffix="×" className="w-24" />
      <button type="submit" aria-label="Add phrase" className={`${btn} ${btnSm}`}>
        <Icon name="add" className="text-[16px]" /> Add
      </button>
    </form>
  );
}

function AddRewrite({ onAdd }) {
  const [original, setOriginal] = useState("");
  const [rewrite, setRewrite] = useState("");
  return (
    <form
      aria-label="Add a rewrite"
      onSubmit={(e) => {
        e.preventDefault();
        if (!original.trim() || !rewrite.trim()) return;
        onAdd(original.trim(), rewrite.trim());
        setOriginal("");
        setRewrite("");
      }}
      className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
    >
      <input aria-label="Original" placeholder="What it says now" required value={original} onChange={(e) => setOriginal(e.target.value)} className={field} />
      <input aria-label="Rewrite" placeholder="What it should say" required value={rewrite} onChange={(e) => setRewrite(e.target.value)} className={field} />
      <button type="submit" aria-label="Add rewrite" className={`${btn} ${btnSm}`}>
        <Icon name="add" className="text-[16px]" /> Add
      </button>
    </form>
  );
}

export default function CommunicationAudit() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="communication_audit" loading={loading} error={error} onRetry={reload} />;

  const { scores, redundantTerms, rewrites } = data;
  const analysis = analyzeAudit(data);
  const maxCount = Math.max(1, ...redundantTerms.map((t) => Number(t?.count) || 0));

  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const addTerm = (term, count) => update((d) => ({ ...d, redundantTerms: [...d.redundantTerms, { id: `t${Date.now()}`, term, count }] }));
  const addRewrite = (original, rewrite) => update((d) => ({ ...d, rewrites: [...d.rewrites, { id: `r${Date.now()}`, original, rewrite, applied: false }] }));

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type === "add_term") {
      const term = coachText(p.term);
      const count = coachNumber(p.count, 1);
      if (!term || count === null) return false;
      addTerm(term, Math.max(1, Math.round(count)));
      return true;
    }
    if (s.action?.type === "add_rewrite") {
      const original = coachText(p.original);
      const rewrite = coachText(p.rewrite);
      if (!original || !rewrite) return false;
      addRewrite(original, rewrite);
      return true;
    }
    return false;
  }

  return (
    <FrameworkFrame
      tool="communication_audit"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <AnswerCard label="Overall" value={analysis.hasContent ? analysis.avg : "—"} unit="/ 100" sub={analysis.summary} />
          <section className={`${card} flex flex-col gap-3 p-4`} aria-labelledby="ca-scores">
            <h2 id="ca-scores" className="text-[15px] font-bold text-ink">Scores</h2>
            {Object.entries(SCORE_META).map(([key, meta]) => (
              <div key={key}>
                <p className="text-sm font-semibold text-ink">{meta.label}</p>
                <p className="text-[13px] text-ink-3">{scoreOf(scores[key]) === null ? "Not scored. Move the slider to score it." : meta.hint}</p>
                <ProgressField
                  label={`${meta.label} score`}
                  value={scores[key]}
                  step={1}
                  suffix=""
                  emptyText="—"
                  onChange={(v) => update((d) => ({ ...d, scores: { ...d.scores, [key]: v } }))}
                  className="mt-1"
                />
              </div>
            ))}
          </section>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <section className={`${card} flex flex-col gap-3 p-4`} aria-labelledby="ca-terms">
            <div>
              <h2 id="ca-terms" className="text-[15px] font-bold text-ink">Repeated phrases</h2>
              <p className="text-[13px] text-ink-3">Words and phrases that show up too often across your messages.</p>
            </div>
            {redundantTerms.length === 0 ? (
              <EmptyHint>No phrases tracked yet. Add the ones you notice repeating.</EmptyHint>
            ) : (
              <ul className="flex flex-col gap-2">
                {redundantTerms.map((t, i) => (
                  <li key={t?.id || i} className="flex items-center gap-3">
                    <span className="w-32 shrink-0 truncate text-sm text-ink" title={t?.term}>{t?.term}</span>
                    <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-bg-soft" aria-hidden="true">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${((Number(t?.count) || 0) / maxCount) * 100}%` }} />
                    </span>
                    <span className="mono w-10 shrink-0 text-right text-[13px] text-ink-2">{Number(t?.count) || 0}×</span>
                    <button
                      type="button"
                      aria-label={`Remove ${t?.term || "phrase"}`}
                      onClick={() => set({ redundantTerms: redundantTerms.filter((_, j) => j !== i) })}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
                    >
                      <Icon name="close" className="text-[16px]" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <AddPhrase onAdd={addTerm} />
          </section>

          <section className={`${card} flex flex-col gap-3 p-4`} aria-labelledby="ca-rewrites">
            <div>
              <h2 id="ca-rewrites" className="text-[15px] font-bold text-ink">Rewrites</h2>
              <p className="text-[13px] text-ink-3">Before and after. Tick each one once it's changed in the real copy.</p>
            </div>
            {rewrites.length === 0 ? (
              <EmptyHint>No rewrites yet. Add the wording you want to change and what it should say.</EmptyHint>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {rewrites.map((r, i) => (
                  <li key={r?.id || i} className="flex items-start gap-3 py-2.5">
                    <input
                      type="checkbox"
                      aria-label={`Applied, ${r?.original || `rewrite ${i + 1}`}`}
                      checked={Boolean(r?.applied)}
                      onChange={() => set({ rewrites: rewrites.map((x, j) => (j === i ? { ...x, applied: !x.applied } : x)) })}
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
                    />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className={`text-ink-3 ${r?.applied ? "line-through" : ""}`}>{r?.original}</p>
                      <p className="flex items-start gap-1 font-semibold text-ink">
                        <Icon name="arrow_forward" className="mt-0.5 text-[15px] text-accent" />
                        <span className="min-w-0">{r?.rewrite}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove rewrite ${i + 1}`}
                      onClick={() => set({ rewrites: rewrites.filter((_, j) => j !== i) })}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
                    >
                      <Icon name="close" className="text-[16px]" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <AddRewrite onAdd={addRewrite} />
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
