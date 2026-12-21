import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint } from "../components/blocks";
import { btnGhost, btnPrimary, btnSm, card } from "../components/ui";
import { COLUMNS, analyzeRetro, vote } from "./retrospective/model";

const COACH_ACTIONS = [
  { type: "add_note", label: "Add to the board", payload: '{"column": one of ["start","stop","continue"], "text": "the note"}' },
  { type: "add_action", label: "Add as an action", payload: '{"text": "the action"}' },
];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const inline = "w-full min-w-0 rounded-md border border-transparent bg-transparent px-1 py-0.5 hover:border-line-2 focus:border-accent focus:bg-bg focus:outline-none";
const arr = (v) => (Array.isArray(v) ? v : []);
const iconBtn = "grid h-7 w-7 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft";

function Note({ note, onChange, onVote, onAction, onRemove }) {
  const name = note.text || "this note";
  return (
    <li className="flex flex-col gap-1.5 rounded-[10px] border border-line bg-bg p-2.5">
      <textarea aria-label={`Note, ${name}`} rows={2} value={note.text ?? ""} onChange={(e) => onChange({ text: e.target.value })} className={`${inline} resize-none text-sm text-ink`} />
      <div className="flex flex-wrap items-center gap-1">
        <button type="button" aria-label={`Remove a vote from ${name}`} onClick={() => onVote(-1)} className={iconBtn}>
          <Icon name="remove" className="text-[17px]" />
        </button>
        <span className="mono min-w-[52px] text-center text-[13px] text-ink-2">{Number(note.votes) || 0} {Number(note.votes) === 1 ? "vote" : "votes"}</span>
        <button type="button" aria-label={`Vote for ${name}`} onClick={() => onVote(1)} className={`${iconBtn} hover:text-accent`}>
          <Icon name="add" className="text-[17px]" />
        </button>
        <button type="button" aria-label={`Make ${name} an action`} onClick={onAction} className={`${btnGhost} ${btnSm} ml-auto`}>
          <Icon name="task_alt" className="text-[16px]" /> Action
        </button>
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className={`${iconBtn} hover:text-flag`}>
          <Icon name="close" className="text-[17px]" />
        </button>
      </div>
    </li>
  );
}

export default function Retrospective() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [drafts, setDrafts] = useState({ start: "", stop: "", continue: "" });
  const [action, setAction] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="retrospective" loading={loading} error={error} onRetry={reload} />;

  const columns = data.columns && typeof data.columns === "object" ? data.columns : {};
  const actions = arr(data.actionItems);
  const a = analyzeRetro(columns, actions);
  const cols = (d) => (d.columns && typeof d.columns === "object" ? d.columns : {});
  const setNotes = (key, fn) => update((d) => ({ ...d, columns: { ...cols(d), [key]: fn(arr(cols(d)[key])) } }));
  const addNote = (key, text) => setNotes(key, (list) => [...list, { id: `n${Date.now()}`, text, votes: 0 }]);
  const setActions = (fn) => update((d) => ({ ...d, actionItems: fn(arr(d.actionItems)) }));
  const addAction = (text) => setActions((list) => [...list, { id: `a${Date.now()}`, text, done: false, priority: false }]);

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    const text = String(p.text || "").trim();
    if (!text) return false;
    if (s.action?.type === "add_note" && COLUMNS.some((c) => c.key === p.column)) {
      addNote(p.column, text);
      return true;
    }
    if (s.action?.type === "add_action") {
      addAction(text);
      return true;
    }
    return false;
  }

  return (
    <FrameworkFrame tool="retrospective" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Most voted"
          value={a.topVoted ? a.topVoted.text || "Untitled note" : "—"}
          valueClassName="text-xl md:text-2xl leading-snug"
          sub={a.topVoted ? `${a.topVoted.column}, ${Number(a.topVoted.votes) || 0} ${Number(a.topVoted.votes) === 1 ? "vote" : "votes"}. ${a.insight}` : a.insight}
        />

        <div className="grid gap-3 lg:grid-cols-3">
          {COLUMNS.map((c) => {
            const notes = arr(columns[c.key]);
            return (
              <section key={c.key} aria-labelledby={`retro-${c.key}`} className={`${card} flex min-w-0 flex-col gap-3 p-3`}>
                <div>
                  <h2 id={`retro-${c.key}`} className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
                    <Icon name={c.icon} className="text-[18px] text-accent" /> {c.label}
                    <span className="mono text-[13px] font-normal text-ink-3">{notes.length}</span>
                  </h2>
                  <p className="text-[13px] text-ink-3">{c.hint}</p>
                </div>
                {notes.length > 0 && (
                  <ul aria-label={`${c.label} notes`} className="flex flex-col gap-2">
                    {notes.map((n, i) => (
                      <Note
                        key={n.id ?? i}
                        note={n}
                        onChange={(patch) => setNotes(c.key, (list) => list.map((x, j) => (j === i ? { ...x, ...patch } : x)))}
                        onVote={(delta) => setNotes(c.key, (list) => list.map((x, j) => (j === i ? vote(x, delta) : x)))}
                        onAction={() => addAction(String(n.text || "").trim() || "Untitled action")}
                        onRemove={() => setNotes(c.key, (list) => list.filter((_, j) => j !== i))}
                      />
                    ))}
                  </ul>
                )}
                <form
                  aria-label={`Add to ${c.label}`}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const t = drafts[c.key].trim();
                    if (!t) return;
                    addNote(c.key, t);
                    setDrafts((v) => ({ ...v, [c.key]: "" }));
                  }}
                  className="mt-auto flex gap-2"
                >
                  <input aria-label={`New ${c.label} note`} placeholder="What happened, not who" value={drafts[c.key]} onChange={(e) => setDrafts((v) => ({ ...v, [c.key]: e.target.value }))} className={`${field} w-0 flex-1`} />
                  <button type="submit" className={`${btnGhost} ${btnSm}`}>Add</button>
                </form>
              </section>
            );
          })}
        </div>

        <section aria-labelledby="retro-actions" className={`${card} p-4`}>
          <h2 id="retro-actions" className="mb-2 text-[15px] font-semibold text-ink">Actions</h2>
          {actions.length === 0 ? (
            <EmptyHint example="Add a required reviewer rule for hotfix branches">Turn the top notes into small actions you'll finish before the next retro.</EmptyHint>
          ) : (
            <ul aria-label="Actions" className="flex flex-col gap-2">
              {actions.map((x, i) => {
                const name = x.text || `action ${i + 1}`;
                return (
                  <li key={x.id ?? i} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-2">
                    <input type="checkbox" aria-label={`Done, ${name}`} checked={!!x.done} onChange={(e) => setActions((list) => list.map((y, j) => (j === i ? { ...y, done: e.target.checked } : y)))} className="accent-[var(--color-accent)]" />
                    <input aria-label={`Action ${i + 1}`} value={x.text ?? ""} onChange={(e) => setActions((list) => list.map((y, j) => (j === i ? { ...y, text: e.target.value } : y)))} className={`${inline} flex-1 text-sm ${x.done ? "text-ink-3 line-through" : "text-ink"}`} />
                    <button type="button" aria-pressed={!!x.priority} aria-label={`Priority, ${name}`} onClick={() => setActions((list) => list.map((y, j) => (j === i ? { ...y, priority: !y.priority } : y)))} className={`${iconBtn} ${x.priority ? "text-warn" : ""}`}>
                      <Icon name="flag" filled={!!x.priority} className="text-[17px]" />
                    </button>
                    <button type="button" aria-label={`Remove ${name}`} onClick={() => setActions((list) => list.filter((_, j) => j !== i))} className={`${iconBtn} hover:text-flag`}>
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <form
            aria-label="Add an action"
            onSubmit={(e) => {
              e.preventDefault();
              if (!action.trim()) return;
              addAction(action.trim());
              setAction("");
            }}
            className="mt-3 flex flex-wrap gap-2"
          >
            <input aria-label="New action" placeholder="Something small you'll finish before the next retro" value={action} onChange={(e) => setAction(e.target.value)} className={`${field} flex-[1_1_240px]`} />
            <button type="submit" className={btnPrimary}>Add action</button>
          </form>
        </section>
      </div>
    </FrameworkFrame>
  );
}
