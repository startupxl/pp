import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { CRITERIA, TIERS, analyze, tierFor } from "./coreCompetency/model";

const COACH_ACTIONS = [{ type: "add_competency", label: "Add this", payload: '{"name": "the competency", "description": "one sentence on what it is"}' }];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const blank = (name, description) => ({ id: `cap${Date.now()}`, name, description, valuable: false, unique: false, extendable: false });

export default function CoreCompetency() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [draft, setDraft] = useState({ name: "", description: "" });
  const [tag, setTag] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="core_competency" loading={loading} error={error} onRetry={reload} />;

  const list = Array.isArray(data.competencies) ? data.competencies : [];
  const tags = Array.isArray(data.tags) ? data.tags : [];
  const a = analyze(list);
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setAt = (i, patch) => set({ competencies: list.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  function add(e) {
    e.preventDefault();
    if (!draft.name.trim()) return;
    set({ competencies: [...list, blank(draft.name.trim(), draft.description.trim())] });
    setDraft({ name: "", description: "" });
  }

  function applySuggestion(s) {
    const { name, description } = s.action?.payload || {};
    if (s.action?.type !== "add_competency" || !String(name || "").trim()) return false;
    set({ competencies: [...list, blank(String(name).trim(), String(description || "").trim())] });
    return true;
  }

  return (
    <FrameworkFrame tool="core_competency" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 lg:grid-cols-[1.1fr_1.4fr]">
          <AnswerCard label="Core competencies" value={`${a.core.length} of ${list.length}`} sub={a.core.length ? a.core.map((c) => c.name).join(" · ") : "Tick all three criteria to make one."} />
          <section aria-labelledby="cc-read" className={`${card} p-4`}>
            <h2 id="cc-read" className="text-[13px] text-ink-3">What it means</h2>
            <p className="mt-1 text-sm text-ink">{a.recommendation}</p>
            {a.developing > 0 && (
              <p className="mt-2 text-sm text-ink-2">
                {a.developing} {a.developing === 1 ? "capability is" : "capabilities are"} still developing and won't hold up as an advantage yet.
              </p>
            )}
          </section>
        </div>

        {list.length === 0 && (
          <EmptyHint example="“Payroll compliance engine for 40 countries”">Add something your company does better than most: a skill, process or know-how.</EmptyHint>
        )}

        {TIERS.map((tier) => {
          const items = list.map((c, i) => [c, i]).filter(([c]) => tierFor(c).label === tier);
          if (!items.length) return null;
          return (
            <section key={tier} aria-label={tier}>
              <h2 className="mb-2 text-[15px] font-semibold text-ink">{tier} <span className="mono text-[13px] font-normal text-ink-3">{items.length}</span></h2>
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {items.map(([c, i]) => (
                  <li key={i} className={`${card} flex flex-col gap-2 p-4 ${tier === "Core competency" ? "border-accent" : ""}`}>
                    <div className="flex items-start gap-2">
                      <h3 className="flex-1 font-semibold text-ink">{c.name || "Untitled"}</h3>
                      <button type="button" aria-label={`Remove ${c.name || "capability"}`} onClick={() => set({ competencies: list.filter((_, j) => j !== i) })} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                        <Icon name="close" className="text-[17px]" />
                      </button>
                    </div>
                    {c.description && <p className="text-sm text-ink-2">{c.description}</p>}
                    <div className="mt-auto flex flex-wrap gap-1.5">
                      {CRITERIA.map((k) => (
                        <button
                          key={k.key}
                          type="button"
                          title={k.hint}
                          aria-pressed={Boolean(c[k.key])}
                          aria-label={`${k.label}, ${c.name || "capability"}`}
                          onClick={() => setAt(i, { [k.key]: !c[k.key] })}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${c[k.key] ? "border-accent bg-accent-tint text-accent" : "border-line-2 text-ink-2 hover:border-ink-3"}`}
                        >
                          <Icon name={c[k.key] ? "check" : "add"} className="text-[14px]" />
                          {k.label}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <form aria-label="Add a capability" onSubmit={add} className={`${card} flex flex-wrap gap-2 p-4`}>
          <input aria-label="Capability name" placeholder="Capability, e.g. onboarding in 10 days" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} className={`${field} flex-[2_1_220px]`} />
          <input aria-label="Capability description" placeholder="Short note (optional)" value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} className={`${field} flex-[3_1_220px]`} />
          <button type="submit" className={btnPrimary}>Add capability</button>
        </form>

        <section aria-labelledby="cc-notes" className={`${card} grid gap-3 p-4 md:grid-cols-[1.5fr_1fr]`}>
          <div>
            <h2 id="cc-notes" className="mb-1.5 text-[15px] font-semibold text-ink">Notes</h2>
            <textarea aria-label="Notes" value={data.notes || ""} onChange={(e) => set({ notes: e.target.value })} rows={3} placeholder="Evidence, open questions, who to ask" className={`${field} w-full resize-y`} />
          </div>
          <div>
            <h2 className="mb-1.5 text-[15px] font-semibold text-ink">Tags</h2>
            <ul aria-label="Tags" className="mb-2 flex flex-wrap gap-1.5">
              {tags.map((t, i) => (
                <li key={i} className="inline-flex items-center gap-1 rounded-full bg-bg-soft px-2.5 py-1 text-xs text-ink-2">
                  {t}
                  <button type="button" aria-label={`Remove tag ${t}`} onClick={() => set({ tags: tags.filter((_, j) => j !== i) })} className="text-ink-3 hover:text-flag">
                    <Icon name="close" className="text-[14px]" />
                  </button>
                </li>
              ))}
            </ul>
            <form
              aria-label="Add a tag"
              onSubmit={(e) => {
                e.preventDefault();
                if (!tag.trim()) return;
                set({ tags: [...tags, tag.trim()] });
                setTag("");
              }}
              className="flex gap-2"
            >
              <input aria-label="New tag" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Add a tag" className={`${field} flex-1`} />
            </form>
          </div>
        </section>
      </div>
    </FrameworkFrame>
  );
}
