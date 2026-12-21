import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, ChoiceCell, EmptyHint } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { ROLES, analyzeRaci, removePerson } from "./raci/model";

const COACH_ACTIONS = [{ type: "add_task", label: "Add this task", payload: '{"name": "the task"}' }];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const arr = (v) => (Array.isArray(v) ? v : []);
const LEGEND = [
  ["R", "Responsible", "does the work"],
  ["A", "Accountable", "owns the result. One per task."],
  ["C", "Consulted", "asked before"],
  ["I", "Informed", "told after"],
];

export default function Raci() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [person, setPerson] = useState({ name: "", role: "" });
  const [taskName, setTaskName] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="raci" loading={loading} error={error} onRetry={reload} />;

  const people = arr(data.people);
  const tasks = arr(data.tasks);
  const a = analyzeRaci(people, tasks);
  const addTask = (name) => update((d) => ({ ...d, tasks: [...arr(d.tasks), { id: `t${Date.now()}`, name, assignments: {} }] }));
  const setRole = (ti, pid, value) =>
    update((d) => ({ ...d, tasks: arr(d.tasks).map((t, j) => (j === ti ? { ...t, assignments: { ...(t.assignments || {}), [pid]: value } } : t)) }));

  function onAddPerson(e) {
    e.preventDefault();
    if (!person.name.trim()) return;
    update((d) => ({ ...d, people: [...arr(d.people), { id: `p${Date.now()}`, name: person.name.trim(), role: person.role.trim() }] }));
    setPerson({ name: "", role: "" });
  }
  function onAddTask(e) {
    e.preventDefault();
    if (!taskName.trim()) return;
    addTask(taskName.trim());
    setTaskName("");
  }
  function applySuggestion(s) {
    const name = String(s.action?.payload?.name || "").trim();
    if (s.action?.type !== "add_task" || !name) return false;
    addTask(name);
    return true;
  }

  return (
    <FrameworkFrame tool="raci" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Tasks without one clear owner" value={a.hasContent ? `${a.ambiguous} of ${tasks.length}` : "—"} sub={a.bottleneckMessage} />

        <section aria-labelledby="raci-grid" className={`${card} min-w-0 p-4`}>
          <h2 id="raci-grid" className="text-[15px] font-semibold text-ink">Who does what</h2>
          <ul aria-label="What the letters mean" className="mt-1 mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-3">
            {LEGEND.map(([k, label, desc]) => (
              <li key={k}><b className="mono text-ink">{k}</b> {label}: {desc}</li>
            ))}
          </ul>
          {people.length === 0 || tasks.length === 0 ? (
            <EmptyHint example="People: Priya (product), Tom (engineering). Task: choose the vendor">Add the people involved and the tasks, then give each person a role in each task.</EmptyHint>
          ) : (
            <div className="relative -mx-4 overflow-x-auto px-4">
              <table className="w-full min-w-[420px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-3">
                    <th scope="col" className="py-2 pr-3 font-medium">Task</th>
                    {people.map((p, pi) => (
                      <th key={p.id ?? pi} scope="col" className="px-1 py-2 text-center font-medium">
                        <span className="block font-semibold text-ink">{p.name}</span>
                        {p.role && <span className="block font-normal">{p.role}</span>}
                      </th>
                    ))}
                    <th scope="col"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((t, ti) => (
                    <tr key={t.id ?? ti} className="border-b border-line last:border-0">
                      <th scope="row" className="py-2 pr-3 text-left font-medium text-ink">
                        <input aria-label={`Task ${ti + 1}`} value={t.name ?? ""} onChange={(e) => update((d) => ({ ...d, tasks: arr(d.tasks).map((x, j) => (j === ti ? { ...x, name: e.target.value } : x)) }))} className="w-full min-w-[140px] rounded-md border border-transparent bg-transparent px-1 py-0.5 hover:border-line-2 focus:border-accent focus:bg-bg focus:outline-none" />
                      </th>
                      {people.map((p, pi) => (
                        <td key={p.id ?? pi} className="px-1 py-2 text-center">
                          <ChoiceCell label={`${p.name}'s role in ${t.name || `task ${ti + 1}`}`} value={(t.assignments || {})[p.id] ?? ""} options={ROLES} onChange={(v) => setRole(ti, p.id, v)} />
                        </td>
                      ))}
                      <td className="py-2 pl-1">
                        <button type="button" aria-label={`Remove ${t.name || `task ${ti + 1}`}`} onClick={() => update((d) => ({ ...d, tasks: arr(d.tasks).filter((_, j) => j !== ti) }))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                          <Icon name="close" className="text-[17px]" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <form aria-label="Add a task" onSubmit={onAddTask} className="mt-3 flex flex-wrap gap-2">
            <input aria-label="New task" placeholder="A task, e.g. train reception staff" value={taskName} onChange={(e) => setTaskName(e.target.value)} className={`${field} flex-[1_1_220px]`} />
            <button type="submit" className={btnPrimary}>Add task</button>
          </form>
        </section>

        <section aria-labelledby="raci-people" className={`${card} p-4`}>
          <h2 id="raci-people" className="mb-2 text-[15px] font-semibold text-ink">People and their load</h2>
          {people.length > 0 && (
            <ul className="mb-3 flex flex-col gap-2">
              {people.map((p, pi) => {
                const load = a.loadByPerson.find((x) => x.id === p.id);
                return (
                  <li key={p.id ?? pi} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] border border-line px-3 py-2">
                    <span className="min-w-0 flex-[1_1_160px]">
                      <span className="font-semibold text-ink">{p.name}</span>
                      {p.role && <span className="text-[13px] text-ink-3">, {p.role}</span>}
                    </span>
                    {load && (
                      <span className="mono text-[13px] text-ink-2">
                        Owns {load.accountablePct}%, works on {load.loadPct}%
                      </span>
                    )}
                    <button type="button" aria-label={`Remove ${p.name || `person ${pi + 1}`}`} onClick={() => update((d) => removePerson(d, pi))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <form aria-label="Add a person" onSubmit={onAddPerson} className="flex flex-wrap gap-2">
            <input aria-label="Person's name" placeholder="Name" value={person.name} onChange={(e) => setPerson((v) => ({ ...v, name: e.target.value }))} className={`${field} flex-[2_1_160px]`} />
            <input aria-label="Person's role" placeholder="Role (optional)" value={person.role} onChange={(e) => setPerson((v) => ({ ...v, role: e.target.value }))} className={`${field} flex-[1_1_120px]`} />
            <button type="submit" className={btnPrimary}>Add person</button>
          </form>
        </section>
      </div>
    </FrameworkFrame>
  );
}
