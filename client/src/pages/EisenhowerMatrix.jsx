import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { useFocusLater } from "../hooks/useFocusLater";
import { AnswerCard, EmptyHint } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { ORDER, QUADRANTS, analyzeEisenhower, sampleTasks } from "./eisenhowerMatrix/model";

const COACH_ACTIONS = [{ type: "add_task", label: "Add this task", payload: '{"text": "the task", "urgent": true|false, "important": true|false}' }];
const DOT = { do: "bg-flag", schedule: "bg-accent", delegate: "bg-glow-1", delete: "bg-line-2" };
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const defaults = (stored) => ({ ...stored, tasks: Array.isArray(stored.tasks) ? stored.tasks : sampleTasks() });

function TaskRow({ task, onChange, onRemove, onMoved }) {
  const name = task.text || "Untitled task";
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[10px] border border-line px-2.5 py-2">
      <textarea aria-label={`Task ${task.index + 1}`} rows={1} value={task.text ?? ""} placeholder="Untitled task" onChange={(e) => onChange({ text: e.target.value.replace(/\n/g, " ") })} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())} className="min-w-0 flex-[1_1_180px] resize-none overflow-hidden rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm leading-snug text-ink [field-sizing:content] hover:border-line-2 focus:border-accent focus:bg-bg focus:outline-none" />
      <label className="flex items-center gap-1.5 text-xs text-ink-2">
        <input type="checkbox" aria-label={`Urgent, ${name}`} checked={!!task.urgent} onChange={(e) => (onMoved(`Urgent, ${name}`), onChange({ urgent: e.target.checked }))} className="accent-[var(--color-accent)]" />
        Urgent
      </label>
      <label className="flex items-center gap-1.5 text-xs text-ink-2">
        <input type="checkbox" aria-label={`Important, ${name}`} checked={!!task.important} onChange={(e) => (onMoved(`Important, ${name}`), onChange({ important: e.target.checked }))} className="accent-[var(--color-accent)]" />
        Important
      </label>
      <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
        <Icon name="close" className="text-[17px]" />
      </button>
    </li>
  );
}

export default function EisenhowerMatrix() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [draft, setDraft] = useState({ text: "", urgent: false, important: false });
  const focusLater = useFocusLater();

  if (loading || notFound || !data) return <FramePlaceholder tool="eisenhower_matrix" loading={loading} error={error} onRetry={reload} />;

  const list = data.tasks;
  const a = analyzeEisenhower(data);
  const setAt = (i, patch) =>
    update((d) => ({ ...d, tasks: (Array.isArray(d.tasks) ? d.tasks : list).map((t, j) => (j === i ? { ...t, ...patch } : t)) }));
  const removeAt = (i) => update((d) => ({ ...d, tasks: (Array.isArray(d.tasks) ? d.tasks : list).filter((_, j) => j !== i) }));
  const addOne = (text, urgent, important) =>
    update((d) => ({ ...d, tasks: [...(Array.isArray(d.tasks) ? d.tasks : list), { id: `t${Date.now()}`, text, urgent, important }] }));

  function add(e) {
    e.preventDefault();
    if (!draft.text.trim()) return;
    addOne(draft.text.trim(), draft.urgent, draft.important);
    setDraft({ text: "", urgent: false, important: false });
  }

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type !== "add_task" || !String(p.text || "").trim()) return false;
    addOne(String(p.text).trim(), p.urgent === true, p.important === true);
    return true;
  }

  const doCount = a.grouped.do.length;

  return (
    <FrameworkFrame tool="eisenhower_matrix" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Needs you now"
          value={`${doCount} ${doCount === 1 ? "task" : "tasks"}`}
          sub={a.overloaded ? "More to do now than to plan. Move one to Schedule." : "Your urgent work is under control."}
        />

        <div className="grid gap-3 md:grid-cols-2">
          {ORDER.map((q) => {
            const items = a.grouped[q];
            return (
              <section key={q} aria-labelledby={`em-${q}`} className={`${card} min-w-0 p-4`}>
                <div className="flex items-baseline gap-2">
                  <span aria-hidden="true" className={`h-2.5 w-2.5 flex-none rounded-full ${DOT[q]}`} />
                  <h2 id={`em-${q}`} className="text-[15px] font-semibold text-ink">{QUADRANTS[q].label}</h2>
                  <span className="mono text-[13px] text-ink-3">{items.length}</span>
                </div>
                <p className="mt-0.5 text-[13px] text-ink-3">{QUADRANTS[q].desc}. {QUADRANTS[q].advice}</p>
                {items.length > 0 ? (
                  <ul aria-label={QUADRANTS[q].label} className="mt-2 flex flex-col gap-2">
                    {items.map((t) => (
                      <TaskRow key={t.index} task={t} onMoved={focusLater} onChange={(patch) => setAt(t.index, patch)} onRemove={() => removeAt(t.index)} />
                    ))}
                  </ul>
                ) : (
                  <ul aria-label={QUADRANTS[q].label} className="mt-2">
                    <li className="text-[13px] text-ink-3">Nothing here yet.</li>
                  </ul>
                )}
              </section>
            );
          })}
        </div>

        <form aria-label="Add a task" onSubmit={add} className={`${card} flex flex-wrap items-center gap-3 p-4`}>
          <input aria-label="Task" placeholder="A task you could finish, e.g. send the board pack" value={draft.text} onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))} className={`${field} flex-[1_1_240px]`} />
          <label className="flex items-center gap-1.5 text-sm text-ink-2">
            <input type="checkbox" checked={draft.urgent} onChange={(e) => setDraft((d) => ({ ...d, urgent: e.target.checked }))} className="accent-[var(--color-accent)]" />
            Urgent
          </label>
          <label className="flex items-center gap-1.5 text-sm text-ink-2">
            <input type="checkbox" checked={draft.important} onChange={(e) => setDraft((d) => ({ ...d, important: e.target.checked }))} className="accent-[var(--color-accent)]" />
            Important
          </label>
          <button type="submit" className={btnPrimary}>Add</button>
        </form>
        {list.length === 0 && <EmptyHint example="Reply to the inspection request by Friday">Add the things on your plate this week.</EmptyHint>}
      </div>
    </FrameworkFrame>
  );
}
