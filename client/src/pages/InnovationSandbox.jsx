import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint, Stat } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { analyzeSandbox, promote, retire, sampleSandbox } from "./innovationSandbox/model";

const defaults = (stored) => ({ ...sampleSandbox(), ...stored });
const COACH_ACTIONS = [{ type: "add_hypothesis", label: "Add as an idea to test", payload: '{"title": "the idea to test", "category": "a short category"}' }];
const field = "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (v === undefined || v === null ? "" : String(v));
const iconBtn = "grid h-8 w-8 place-items-center rounded-md text-ink-3 hover:bg-bg-soft";

function Column({ name, count, hint, children }) {
  return (
    <section aria-label={name} className={`${card} flex flex-col gap-3 p-4`}>
      <div>
        <h2 className="text-[15px] font-semibold text-ink">
          {name} <span className="mono text-[13px] font-normal text-ink-3">{count}</span>
        </h2>
        <p className="text-[13px] text-ink-3">{hint}</p>
      </div>
      {children}
    </section>
  );
}

export default function InnovationSandbox() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [draft, setDraft] = useState({ title: "", category: "" });

  if (loading || notFound || !data) return <FramePlaceholder tool="innovation_sandbox" loading={loading} error={error} onRetry={reload} />;

  const hyps = list(data.hypotheses);
  const promoted = list(data.promoted);
  const graveyard = list(data.graveyard);
  const snippets = list(data.researchSnippets);
  const a = analyzeSandbox(data);
  const setHyp = (i, patch) => update((d) => ({ ...d, hypotheses: list(d.hypotheses).map((h, j) => (j === i ? { ...h, ...patch } : h)) }));
  const addIdea = (t, c) =>
    update((d) => ({ ...d, hypotheses: [...list(d.hypotheses), { id: `h${Date.now()}`, title: t, category: c || "Uncategorized", stage: "testing", score: 5, note: "" }] }));

  function submit(e) {
    e.preventDefault();
    if (!draft.title.trim()) return;
    addIdea(draft.title.trim(), draft.category.trim());
    setDraft({ title: "", category: "" });
  }

  function applySuggestion(s) {
    const { title: t, category } = s.action?.payload || {};
    if (s.action?.type !== "add_hypothesis" || !str(t).trim()) return false;
    addIdea(str(t).trim(), str(category).trim());
    return true;
  }

  return (
    <FrameworkFrame tool="innovation_sandbox" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
          <AnswerCard
            label="Ready to promote"
            value={a.readyToPromote.length}
            sub={a.readyToPromote[0] ? `${a.readyToPromote.map((h) => h.title).join(", ")} scored 8 or more.` : "Ideas that score 8 or more on evidence show up here."}
            className="sm:col-span-2 xl:col-span-1"
          />
          <Stat label="Average evidence" value={hyps.length ? `${a.avgScore.toFixed(1)} of 10` : "—"} sub={`${hyps.length} ${hyps.length === 1 ? "idea" : "ideas"} in testing`} />
          <Stat label="Needs attention" value={a.needsAttention.length} sub={a.needsAttention.length ? "below 5: retest or retire" : "nothing below 5"} />
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Column name="Testing" count={hyps.length} hint="Score each idea 0–10 on the evidence you have so far.">
            <form aria-label="Add an idea" onSubmit={submit} className="flex flex-wrap gap-2">
              <input aria-label="New idea" value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} placeholder="e.g. Per-seat pricing for small teams" className={`${field} flex-[2_1_180px]`} />
              <input aria-label="Category" value={draft.category} onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))} placeholder="Category" className={`${field} flex-[1_1_100px]`} />
              <button type="submit" className={btnPrimary}>Add idea</button>
            </form>
            {hyps.length === 0 && <EmptyHint example="“WhatsApp reminders will cut no-shows by a third”">Add a bet you can test in a few weeks.</EmptyHint>}
            <ul className="flex flex-col gap-3">
              {hyps.map((h, i) => {
                const score = Math.max(0, Math.min(10, Number(h.score) || 0));
                const label = str(h.title) || `Idea ${i + 1}`;
                return (
                  <li key={i} className="flex flex-col gap-2 rounded-[12px] border border-line p-3">
                    <div className="flex items-start gap-1.5">
                      <div className="min-w-0 flex-1">
                        <input aria-label={`Idea ${i + 1}`} value={str(h.title)} onChange={(e) => setHyp(i, { title: e.target.value })} className="w-full rounded-md bg-transparent px-1 py-0.5 text-sm font-semibold text-ink focus:bg-bg-soft focus:outline-none" />
                        {h.category && <p className="px-1 text-xs text-ink-3">{h.category}</p>}
                      </div>
                      <button type="button" aria-label={`Promote ${label}`} title="Promote to the roadmap" onClick={() => update((d) => promote(d, i))} className={`${iconBtn} hover:text-success-ink`}>
                        <Icon name="rocket_launch" className="text-[18px]" />
                      </button>
                      <button type="button" aria-label={`Retire ${label}`} title="Move to the graveyard" onClick={() => update((d) => retire(d, i))} className={`${iconBtn} hover:text-flag`}>
                        <Icon name="block" className="text-[18px]" />
                      </button>
                    </div>
                    <textarea aria-label={`Evidence so far, ${label}`} value={str(h.note)} onChange={(e) => setHyp(i, { note: e.target.value })} rows={2} placeholder="What have you seen so far?" className={`${field} resize-y text-[13px]`} />
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="0"
                        max="10"
                        step="0.1"
                        aria-label={`Evidence score, ${label}`}
                        value={score}
                        onChange={(e) => setHyp(i, { score: Number(e.target.value) })}
                        className="flex-1 accent-[var(--color-accent)]"
                      />
                      <span className={`mono w-9 text-right text-sm font-semibold ${score >= 8 ? "text-success-ink" : score < 5 ? "text-flag" : "text-ink"}`}>{score.toFixed(1)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Column>

          <Column name="Promoted" count={promoted.length} hint="Moved onto the roadmap.">
            {promoted.length === 0 && <p className="text-[13px] text-ink-3">Nothing promoted yet. Promote an idea once the evidence is strong.</p>}
            <ul className="flex flex-col gap-2">
              {promoted.map((p, i) => (
                <li key={i} className="flex items-center gap-2 rounded-[10px] bg-success-tint px-3 py-2">
                  <Icon name="rocket_launch" className="text-[18px] text-success-ink" />
                  <span className="min-w-0 flex-1 text-sm font-medium text-ink">{p.title}</span>
                  {p.status && <span className="text-xs text-success-ink">{p.status}</span>}
                </li>
              ))}
            </ul>
          </Column>

          <Column name="Graveyard" count={graveyard.length} hint="Retired ideas, and why. Worth a look before testing something similar.">
            {graveyard.length === 0 && <p className="text-[13px] text-ink-3">No retired ideas yet.</p>}
            <ul className="flex flex-col gap-2">
              {graveyard.map((g, i) => (
                <li key={i} className="rounded-[10px] border border-line px-3 py-2">
                  <p className="text-sm text-ink-2 line-through decoration-line-2">{g.title}</p>
                  <p className="text-xs text-ink-3">{[g.reason, g.date].filter(Boolean).join(", ")}</p>
                </li>
              ))}
            </ul>
          </Column>
        </div>

        {snippets.length > 0 && (
          <section aria-labelledby="is-research" className={`${card} p-4`}>
            <h2 id="is-research" className="mb-2 text-[15px] font-semibold text-ink">What customers said</h2>
            <ul className="grid gap-2 md:grid-cols-2">
              {snippets.map((r, i) => (
                <li key={i} className="rounded-[10px] bg-bg-soft px-3 py-2">
                  <blockquote className="text-sm text-ink">“{r.quote}”</blockquote>
                  {r.source && <p className="mt-1 text-xs text-ink-3">{r.source}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </FrameworkFrame>
  );
}
