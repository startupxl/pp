import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { isDate } from "../lib/date";
import { AnswerCard, EmptyHint, NumberField, ProgressField } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { PX_PER_DAY, averageProgress, computeTimeline, diffDays, finishDate, formatDate } from "./projectWorkspace/model";
import { num } from "../lib/num";

const COACH_ACTIONS = [{ type: "add_task", label: "Add to the plan", payload: '{"name": "the task", "start": "YYYY-MM-DD", "duration": days as a number}' }];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const cell = "min-w-0 rounded-[8px] border border-line-2 bg-bg px-2 py-1 text-sm text-ink focus:border-accent focus:outline-none";
const arr = (v) => (Array.isArray(v) ? v : []);
const ROW = 40;
const blank = { name: "", start: "", duration: 5, milestone: false };

// Saves when you leave the field, so a half-typed year is never stored.
function DateField({ label, value, onCommit, className }) {
  return (
    <input
      key={value}
      aria-label={label}
      type="date"
      defaultValue={value}
      onBlur={(e) => e.target.value !== value && onCommit(e.target.value)}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className={className}
    />
  );
}

function Gantt({ timeline, today }) {
  const width = Math.max(600, timeline.totalDays * PX_PER_DAY);
  const todayOffset = diffDays(timeline.rangeStart, today);
  const showToday = todayOffset >= 0 && todayOffset <= timeline.totalDays;
  const weeks = Math.ceil(timeline.totalDays / 7);
  return (
    <div className="relative -mx-4 overflow-x-auto px-4">
      <div className="relative" style={{ width, height: timeline.tasks.length * ROW + 28 }}>
        {Array.from({ length: weeks }, (_, w) => {
          const d = new Date(timeline.rangeStart);
          d.setDate(d.getDate() + w * 7);
          return (
            <span key={w} className="absolute top-0 h-full border-l border-line pl-1 text-[11px] text-ink-3" style={{ left: w * 7 * PX_PER_DAY }}>
              {formatDate(d, { day: "numeric", month: "short" })}
            </span>
          );
        })}
        {showToday && (
          <span aria-hidden="true" className="absolute top-0 z-10 h-full w-px bg-flag" style={{ left: todayOffset * PX_PER_DAY }}>
            <span className="absolute top-0 left-1 rounded bg-flag px-1 text-[10px] whitespace-nowrap text-white">Today</span>
          </span>
        )}
        <ul aria-label="Timeline" className="absolute inset-x-0 top-7">
          {timeline.tasks.map((t) => (
            <li key={t.id ?? t.index} className="relative" style={{ height: ROW }}>
              {t.milestone ? (
                <span className="absolute top-2.5 flex items-center gap-1.5" style={{ left: t.left - 7 }}>
                  <span aria-hidden="true" className="h-3.5 w-3.5 rotate-45 bg-ink" />
                  <span className="text-xs font-semibold whitespace-nowrap text-ink">{t.name}</span>
                </span>
              ) : (
                <span className="absolute top-1.5 flex h-7 items-center overflow-hidden rounded-[8px] bg-accent" style={{ left: t.left, width: t.width }}>
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-white/25" style={{ width: `${Math.min(100, num(t.progress))}%` }} />
                  <span className="relative truncate px-2 text-xs font-semibold text-white">{t.name}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function ProjectWorkspace() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [draft, setDraft] = useState(blank);

  if (loading || notFound || !data) return <FramePlaceholder tool="project_workspace" loading={loading} error={error} onRetry={reload} />;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tasks = arr(data.tasks);
  const timeline = computeTimeline(tasks, today);
  const finish = finishDate(tasks, today);
  const milestones = tasks.filter((t) => t.milestone).length;
  const work = tasks.length - milestones;
  const setAt = (i, patch) => update((d) => ({ ...d, tasks: arr(d.tasks).map((t, j) => (j === i ? { ...t, ...patch } : t)) }));
  const addTask = (t) => update((d) => ({ ...d, tasks: [...arr(d.tasks), { id: `gt${Date.now()}`, progress: 0, ...t }] }));

  function add(e) {
    e.preventDefault();
    if (!draft.name.trim() || !draft.start) return;
    addTask({ name: draft.name.trim(), start: draft.start, duration: draft.milestone ? 0 : Number(draft.duration) || 1, milestone: draft.milestone });
    setDraft(blank);
  }
  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type !== "add_task" || !isDate(p.start)) return false;
    const name = coachText(p.name);
    const duration = coachNumber(p.duration, 1);
    if (!name || duration === null) return false;
    addTask({ name, start: p.start, duration: duration > 0 ? duration : 1, milestone: false });
    return true;
  }

  return (
    <FrameworkFrame tool="project_workspace" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Finishes"
          value={finish ? formatDate(finish) : "—"}
          sub={tasks.length ? `${work} ${work === 1 ? "task" : "tasks"}, ${milestones} ${milestones === 1 ? "milestone" : "milestones"}, ${averageProgress(tasks)}% done on average.` : "Add tasks with a start date to see when you'll finish."}
        />

        <section aria-labelledby="pw-gantt" className={`${card} min-w-0 p-4`}>
          <h2 id="pw-gantt" className="mb-2 text-[15px] font-semibold text-ink">Timeline</h2>
          {tasks.length === 0 ? <EmptyHint example="Sign the lease, starting 2 March, 5 days">Add each task with a start date and how many days it takes.</EmptyHint> : <Gantt timeline={timeline} today={today} />}
        </section>

        {tasks.length > 0 && (
          <section aria-labelledby="pw-tasks" className={`${card} min-w-0 p-4`}>
            <h2 id="pw-tasks" className="mb-2 text-[15px] font-semibold text-ink">Tasks</h2>
            <ul aria-label="Tasks" className="flex flex-col gap-2">
              {tasks.map((t, i) => {
                const name = t.name || `task ${i + 1}`;
                return (
                  <li key={t.id ?? i} className="flex flex-wrap items-center gap-2 rounded-[10px] border border-line px-2.5 py-2">
                    <input aria-label={`Task ${i + 1}`} value={t.name ?? ""} onChange={(e) => setAt(i, { name: e.target.value })} className={`${cell} flex-[2_1_180px] font-semibold`} />
                    <DateField label={`Start date, ${name}`} value={t.start ?? ""} onCommit={(v) => setAt(i, { start: v })} className={`${cell} w-[150px]`} />
                    {!t.milestone && <NumberField label={`Duration in days, ${name}`} value={t.duration} min={0} suffix="d" onChange={(v) => setAt(i, { duration: v })} className="w-[84px]" />}
                    <label className="flex items-center gap-1.5 text-xs text-ink-2">
                      <input type="checkbox" aria-label={`Milestone, ${name}`} checked={!!t.milestone} onChange={(e) => setAt(i, { milestone: e.target.checked, ...(e.target.checked ? { duration: 0 } : {}) })} className="accent-[var(--color-accent)]" />
                      Milestone
                    </label>
                    {!t.milestone && <ProgressField label={`Progress, ${name}`} value={t.progress ?? 0} onChange={(v) => setAt(i, { progress: v })} className="flex-[1_1_160px]" />}
                    <button type="button" aria-label={`Remove ${name}`} onClick={() => update((d) => ({ ...d, tasks: arr(d.tasks).filter((_, j) => j !== i) }))} className="ml-auto grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <form aria-label="Add a task" onSubmit={add} className={`${card} flex flex-wrap items-center gap-2 p-4`}>
          <input aria-label="New task" placeholder="What gets done" value={draft.name} onChange={(e) => setDraft((v) => ({ ...v, name: e.target.value }))} className={`${field} flex-[2_1_200px]`} />
          <input aria-label="New task start date" type="date" value={draft.start} onChange={(e) => setDraft((v) => ({ ...v, start: e.target.value }))} className={`${field} w-[160px]`} />
          {!draft.milestone && (
            <label className="flex items-center gap-2 text-sm text-ink-2">
              Days
              <input aria-label="New task days" type="number" min={1} value={draft.duration} onChange={(e) => setDraft((v) => ({ ...v, duration: e.target.value }))} className={`${field} w-20`} />
            </label>
          )}
          <label className="flex items-center gap-1.5 text-sm text-ink-2">
            <input type="checkbox" checked={draft.milestone} onChange={(e) => setDraft((v) => ({ ...v, milestone: e.target.checked }))} className="accent-[var(--color-accent)]" />
            Milestone
          </label>
          <button type="submit" className={btnPrimary}>Add task</button>
        </form>
      </div>
    </FrameworkFrame>
  );
}
