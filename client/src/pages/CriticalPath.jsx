import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { AnswerCard, EmptyHint, NumberField, Stat } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { computeCPM, removeTask, riskFor } from "./criticalPath/model";

const COACH_ACTIONS = [{ type: "add_task", label: "Add this task", payload: '{"name": "what gets done", "duration": days as a number}' }];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const arr = (v) => (Array.isArray(v) ? v : []);
const blank = { name: "", duration: 1, dependencies: [] };

export default function CriticalPath() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [draft, setDraft] = useState(blank);

  if (loading || notFound || !data) return <FramePlaceholder tool="critical_path" loading={loading} error={error} onRetry={reload} />;

  const tasks = arr(data.tasks);
  const cpm = computeCPM(tasks.map((t, index) => ({ ...t, index })));
  const nameOf = Object.fromEntries(tasks.map((t) => [t.id, t.name || "Untitled"]));
  const path = cpm.results.filter((r) => r.critical);
  const span = Math.max(1, cpm.projectDuration);
  const addTask = (t) => update((d) => ({ ...d, tasks: [...arr(d.tasks), { id: `ct${Date.now()}`, ...t }] }));
  const setAt = (i, patch) => update((d) => ({ ...d, tasks: arr(d.tasks).map((t, j) => (j === i ? { ...t, ...patch } : t)) }));

  function add(e) {
    e.preventDefault();
    if (!draft.name.trim()) return;
    addTask({ name: draft.name.trim(), duration: Number(draft.duration) || 1, dependencies: [...draft.dependencies] });
    setDraft(blank);
  }
  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type !== "add_task") return false;
    const name = coachText(p.name);
    const duration = coachNumber(p.duration, 1);
    if (!name || duration === null) return false;
    addTask({ name, duration: duration > 0 ? duration : 1, dependencies: [] });
    return true;
  }

  return (
    <FrameworkFrame tool="critical_path" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <AnswerCard
            label="Project length"
            value={tasks.length ? `${cpm.projectDuration} days` : "—"}
            sub={path.length ? `Critical path: ${path.map((r) => r.name || "Untitled").join(" → ")}. A delay on any of these delays the finish.` : "Add tasks and what each depends on to find the critical path."}
          />
          <Stat label="On the critical path" value={tasks.length ? `${cpm.criticalCount} of ${cpm.total} tasks` : "—"} sub="these have no slack" />
        </div>

        <section aria-labelledby="cp-tasks" className={`${card} min-w-0 p-4`}>
          <h2 id="cp-tasks" className="mb-2 text-[15px] font-semibold text-ink">Tasks in start order</h2>
          {tasks.length === 0 ? (
            <EmptyHint example="Sign the lease, 5 days, then fit out the rooms, 20 days">Add each task with how many days it takes and what has to finish first.</EmptyHint>
          ) : (
            <div className="relative -mx-4 overflow-x-auto px-4">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-3">
                    <th scope="col" className="py-2 pr-2 font-medium">Task</th>
                    <th scope="col" className="px-1 py-2 font-medium">Days</th>
                    <th scope="col" className="px-1 py-2 font-medium">Depends on</th>
                    <th scope="col" className="px-1 py-2 font-medium">When</th>
                    <th scope="col" className="px-1 py-2 text-right font-medium">Slack</th>
                    <th scope="col" className="px-1 py-2 font-medium">Risk</th>
                    <th scope="col"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {cpm.results.map((r) => {
                    const risk = riskFor(r);
                    const name = r.name || "Untitled";
                    return (
                      <tr key={r.id ?? r.index} className="border-b border-line last:border-0">
                        <th scope="row" className={`py-2 pr-2 text-left font-medium ${r.critical ? "text-ink" : "text-ink-2"}`}>{name}</th>
                        <td className="px-1 py-2">
                          <NumberField label={`Duration in days, ${name}`} value={r.duration} min={0} commitOnBlur onChange={(v) => setAt(r.index, { duration: v })} className="w-[72px]" />
                        </td>
                        <td className="px-1 py-2 text-[13px] text-ink-3">{arr(r.dependencies).map((d) => nameOf[d]).filter(Boolean).join(", ") || "Nothing"}</td>
                        <td className="px-1 py-2">
                          <span className="sr-only">Day {r.es} to day {r.ef}</span>
                          <span aria-hidden="true" className="relative block h-2 w-40 rounded-full bg-bg-soft">
                            <span className={`absolute top-0 h-2 rounded-full ${r.critical ? "bg-accent" : "bg-line-2"}`} style={{ left: `${(r.es / span) * 100}%`, width: `${Math.max(2, ((r.ef - r.es) / span) * 100)}%` }} />
                          </span>
                        </td>
                        <td className="mono px-1 py-2 text-right text-ink-2">{r.slack}d</td>
                        <td className="px-1 py-2">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${risk.tone}`}>{risk.label}</span>
                        </td>
                        <td className="py-2 pl-1">
                          <button type="button" aria-label={`Remove ${name}`} onClick={() => update((d) => ({ ...d, tasks: removeTask(arr(d.tasks), r.index) }))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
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
        </section>

        <form aria-label="Add a task" onSubmit={add} className={`${card} flex flex-col gap-3 p-4`}>
          <div className="flex flex-wrap gap-2">
            <input aria-label="New task" placeholder="What gets done, e.g. install X-ray equipment" value={draft.name} onChange={(e) => setDraft((v) => ({ ...v, name: e.target.value }))} className={`${field} flex-[1_1_240px]`} />
            <label className="flex items-center gap-2 text-sm text-ink-2">
              Days
              <input aria-label="New task days" type="number" min={1} value={draft.duration} onChange={(e) => setDraft((v) => ({ ...v, duration: e.target.value }))} className={`${field} w-20`} />
            </label>
            <button type="submit" className={btnPrimary}>Add task</button>
          </div>
          {tasks.length > 0 && (
            <fieldset className="flex flex-wrap gap-x-4 gap-y-1.5">
              <legend className="mb-1 text-[13px] text-ink-3">Has to wait for</legend>
              {tasks.map((t, i) => (
                <label key={t.id ?? i} className="flex items-center gap-1.5 text-sm text-ink-2">
                  <input
                    type="checkbox"
                    checked={draft.dependencies.includes(t.id)}
                    onChange={() => setDraft((v) => ({ ...v, dependencies: v.dependencies.includes(t.id) ? v.dependencies.filter((d) => d !== t.id) : [...v.dependencies, t.id] }))}
                    className="accent-[var(--color-accent)]"
                  />
                  {t.name || "Untitled"}
                </label>
              ))}
            </fieldset>
          )}
        </form>
      </div>
    </FrameworkFrame>
  );
}
