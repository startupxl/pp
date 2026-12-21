import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { useFocusLater } from "../hooks/useFocusLater";
import { AnswerCard, EmptyHint, NumberField } from "../components/blocks";
import { btnGhost, btnPrimary, btnSm, card } from "../components/ui";
import { moveTask, sprintStats } from "./sprintPlanning/model";

const COACH_ACTIONS = [{ type: "add_task", label: "Add to the backlog", payload: '{"title": "the task", "points": a number, "priority": one of ["high","low","none"]}' }];
const PRIORITY = { high: { icon: "priority_high", label: "High priority", tone: "text-flag" }, low: { icon: "low_priority", label: "Low priority", tone: "text-ink-3" } };
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const arr = (v) => (Array.isArray(v) ? v : []);
const blank = { key: "", title: "", points: 1, assignee: "", priority: "none" };

function TaskCard({ task, from, onMove, onRemove }) {
  const name = task.title || task.key || "this task";
  const p = PRIORITY[task.priority];
  return (
    <li className="flex flex-col gap-2 rounded-[10px] border border-line bg-bg p-3">
      <div className="flex items-start justify-between gap-2">
        <span className="mono rounded-md bg-bg-soft px-1.5 py-0.5 text-xs text-ink-2">{task.key || "TASK"}</span>
        {p && (
          <span className={`inline-flex items-center gap-0.5 text-xs ${p.tone}`}>
            <Icon name={p.icon} className="text-[16px]" /> {p.label}
          </span>
        )}
      </div>
      <p className="text-sm font-semibold leading-snug text-ink">{task.title}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-ink-3">{task.assignee || "Unassigned"}</span>
        <span className="mono ml-auto rounded-full bg-accent-tint px-2 py-0.5 text-xs font-semibold text-accent">{Number(task.points) || 0} pts</span>
        <button type="button" aria-label={`Move ${name} to the ${from === "backlog" ? "sprint" : "backlog"}`} onClick={onMove} className={`${btnGhost} ${btnSm}`}>
          {from === "backlog" ? (
            <>
              Sprint <Icon name="arrow_forward" className="text-[16px]" />
            </>
          ) : (
            <>
              <Icon name="arrow_back" className="text-[16px]" /> Backlog
            </>
          )}
        </button>
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
          <Icon name="close" className="text-[17px]" />
        </button>
      </div>
    </li>
  );
}

export default function SprintPlanning() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [draft, setDraft] = useState(blank);
  const focusLater = useFocusLater();

  if (loading || notFound || !data) return <FramePlaceholder tool="sprint_planning" loading={loading} error={error} onRetry={reload} />;

  const s = sprintStats(data);
  const lists = { backlog: arr(data.backlog), sprint: arr(data.sprint) };
  const addToBacklog = (t) => update((d) => ({ ...d, backlog: [...arr(d.backlog), { id: `t${Date.now()}`, ...t }] }));

  function add(e) {
    e.preventDefault();
    if (!draft.title.trim()) return;
    addToBacklog({ key: draft.key.trim() || "TASK", title: draft.title.trim(), points: Number(draft.points) || 1, assignee: draft.assignee.trim(), priority: draft.priority });
    setDraft(blank);
  }
  function applySuggestion(sug) {
    const p = sug.action?.payload || {};
    if (sug.action?.type !== "add_task") return false;
    const title = coachText(p.title);
    const points = coachNumber(p.points, 1);
    if (!title || points === null) return false;
    addToBacklog({ key: "TASK", title, points: points > 0 ? points : 1, assignee: "", priority: ["high", "low", "none"].includes(p.priority) ? p.priority : "none" });
    return true;
  }

  return (
    <FrameworkFrame tool="sprint_planning" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <section aria-labelledby="sp-goal" className={`${card} p-4`}>
          <h2 id="sp-goal" className="mb-1 text-[13px] font-semibold text-ink-3">Sprint goal</h2>
          <textarea aria-label="Sprint goal" rows={2} value={data.sprintGoal ?? ""} placeholder="What will be true at the end of the sprint" onChange={(e) => update((d) => ({ ...d, sprintGoal: e.target.value }))} className="w-full resize-none border-0 bg-transparent text-lg font-semibold leading-snug text-ink outline-none placeholder:text-ink-3" />
          {!String(data.sprintGoal || "").trim() && <EmptyHint example="Clinics can move an appointment without calling reception">Write what will be true at the end, in one sentence.</EmptyHint>}
        </section>

        <div className="grid gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <AnswerCard label="Committed" value={`${s.committed} of ${s.capacity} points`} sub={`${s.utilizationPct}% of capacity.`}>
            <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${s.health.tone}`}>{s.health.label}</span>
            <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-accent" style={{ width: `${s.utilizationPct}%` }} />
            </div>
          </AnswerCard>
          <section aria-labelledby="sp-cap" className={`${card} p-4`}>
            <h2 id="sp-cap" className="mb-2 text-[15px] font-semibold text-ink">Capacity</h2>
            <NumberField label="Capacity in points" value={data.capacity ?? 60} min={0} suffix="pts" commitOnBlur onChange={(v) => update((d) => ({ ...d, capacity: v }))} />
            <p className="mt-2 text-[13px] text-ink-3">Take off holidays and meetings before you commit.</p>
          </section>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          {[
            ["backlog", "Backlog", "Nothing waiting. Add tasks below."],
            ["sprint", "This sprint", "Move tasks here from the backlog."],
          ].map(([key, label, empty]) => (
            <section key={key} aria-labelledby={`sp-${key}`} className={`${card} min-w-0 p-3`}>
              <h2 id={`sp-${key}`} className="mb-2 flex items-baseline gap-2 text-[15px] font-semibold text-ink">
                {label}
                <span className="mono text-[13px] font-normal text-ink-3">
                  {lists[key].length} tasks, {lists[key].reduce((n, t) => n + (Number(t.points) || 0), 0)} pts
                </span>
              </h2>
              {lists[key].length === 0 ? (
                <p className="text-[13px] text-ink-3">{empty}</p>
              ) : (
                <ul aria-label={label} className="flex flex-col gap-2">
                  {lists[key].map((t, i) => (
                    <TaskCard key={t.id ?? i} task={t} from={key} onMove={() => (focusLater(`Move ${t.title || t.key || "this task"} to the ${key}`), update((d) => moveTask(d, key, i)))} onRemove={() => update((d) => ({ ...d, [key]: arr(d[key]).filter((_, j) => j !== i) }))} />
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <form aria-label="Add a task to the backlog" onSubmit={add} className={`${card} flex flex-wrap items-center gap-2 p-4`}>
          <input aria-label="Task key" placeholder="Key, e.g. BK-45" value={draft.key} onChange={(e) => setDraft((v) => ({ ...v, key: e.target.value }))} className={`${field} w-28`} />
          <input aria-label="Task title" placeholder="What gets done" value={draft.title} onChange={(e) => setDraft((v) => ({ ...v, title: e.target.value }))} className={`${field} flex-[2_1_200px]`} />
          <input aria-label="Points" type="number" min={1} value={draft.points} onChange={(e) => setDraft((v) => ({ ...v, points: e.target.value }))} className={`${field} w-20`} />
          <input aria-label="Assignee" placeholder="Assignee" value={draft.assignee} onChange={(e) => setDraft((v) => ({ ...v, assignee: e.target.value }))} className={`${field} flex-[1_1_120px]`} />
          <select aria-label="Priority" value={draft.priority} onChange={(e) => setDraft((v) => ({ ...v, priority: e.target.value }))} className={field}>
            <option value="none">No priority</option>
            <option value="high">High</option>
            <option value="low">Low</option>
          </select>
          <button type="submit" className={btnPrimary}>Add to backlog</button>
        </form>
      </div>
    </FrameworkFrame>
  );
}
