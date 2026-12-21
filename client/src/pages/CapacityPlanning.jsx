import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { AnswerCard, EmptyHint, NumberField } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { analyzeCapacity, projectPct, tierFor } from "./capacityPlanning/model";

const COACH_ACTIONS = [{ type: "add_member", label: "Add to the team", payload: '{"name": "who", "role": "their role", "capacityHours": hours as a number}' }];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const arr = (v) => (Array.isArray(v) ? v : []);
const removeBtn = "grid h-7 w-7 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag";

function Bar({ pct, tone }) {
  return (
    <span aria-hidden="true" className="relative block h-2 w-full overflow-hidden rounded-full bg-bg-soft">
      <span className={`absolute inset-y-0 left-0 rounded-full ${tone}`} style={{ width: `${Math.min(100, pct)}%` }} />
    </span>
  );
}

export default function CapacityPlanning() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [member, setMember] = useState({ name: "", role: "", capacityHours: 40, allocatedHours: 0 });
  const [project, setProject] = useState({ name: "", totalHours: "", allocatedHours: "" });

  if (loading || notFound || !data) return <FramePlaceholder tool="capacity_planning" loading={loading} error={error} onRetry={reload} />;

  const members = arr(data.members);
  const projects = arr(data.projects);
  const a = analyzeCapacity(members);
  const setMemberAt = (i, patch) => update((d) => ({ ...d, members: arr(d.members).map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
  const addMember = (m) => update((d) => ({ ...d, members: [...arr(d.members), { id: `m${Date.now()}`, ...m }] }));

  function onAddMember(e) {
    e.preventDefault();
    if (!member.name.trim()) return;
    addMember({ name: member.name.trim(), role: member.role.trim(), capacityHours: Number(member.capacityHours) || 40, allocatedHours: Number(member.allocatedHours) || 0 });
    setMember({ name: "", role: "", capacityHours: 40, allocatedHours: 0 });
  }
  function onAddProject(e) {
    e.preventDefault();
    if (!project.name.trim()) return;
    update((d) => ({ ...d, projects: [...arr(d.projects), { id: `p${Date.now()}`, name: project.name.trim(), totalHours: Number(project.totalHours) || 0, allocatedHours: Number(project.allocatedHours) || 0 }] }));
    setProject({ name: "", totalHours: "", allocatedHours: "" });
  }
  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type !== "add_member") return false;
    const name = coachText(p.name);
    const capacityHours = coachNumber(p.capacityHours, 40);
    if (!name || capacityHours === null) return false;
    addMember({ name, role: coachText(p.role), capacityHours: capacityHours > 0 ? capacityHours : 40, allocatedHours: 0 });
    return true;
  }

  return (
    <FrameworkFrame tool="capacity_planning" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Team load" value={members.length ? `${a.avgUtilization}%` : "—"} sub={a.insight} />

        <section aria-labelledby="cap-team" className={`${card} p-4`}>
          <h2 id="cap-team" className="mb-2 text-[15px] font-semibold text-ink">People</h2>
          {members.length === 0 ? (
            <EmptyHint example="Aisha Khan, engineer, 64 hours in the next two weeks">Add each person with the hours they really have, after meetings and leave.</EmptyHint>
          ) : (
            <ul aria-label="People" className="flex flex-col gap-2">
              {a.withPct.map((m) => {
                const tier = tierFor(m.pct);
                const name = m.name || `person ${m.index + 1}`;
                return (
                  <li key={m.id ?? m.index} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border border-line px-3 py-2.5">
                    <span className="min-w-0 flex-[1_1_150px]">
                      <span className="block font-semibold text-ink">{m.name}</span>
                      {m.role && <span className="block text-xs text-ink-3">{m.role}</span>}
                    </span>
                    <span className="flex min-w-[140px] flex-[2_1_160px] items-center gap-2">
                      <Bar pct={m.pct} tone={tier.bar} />
                      <span className="mono w-11 text-right text-sm text-ink-2">{m.pct}%</span>
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tier.tone}`}>{tier.label}</span>
                    <NumberField label={`Allocated hours, ${name}`} value={m.allocatedHours} min={0} suffix="h" commitOnBlur onChange={(v) => setMemberAt(m.index, { allocatedHours: v })} className="w-[88px]" />
                    <span className="text-xs text-ink-3">of</span>
                    <NumberField label={`Capacity hours, ${name}`} value={m.capacityHours} min={0} suffix="h" commitOnBlur onChange={(v) => setMemberAt(m.index, { capacityHours: v })} className="w-[88px]" />
                    <button type="button" aria-label={`Remove ${name}`} onClick={() => update((d) => ({ ...d, members: arr(d.members).filter((_, j) => j !== m.index) }))} className={removeBtn}>
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <form aria-label="Add a person" onSubmit={onAddMember} className="mt-3 flex flex-wrap items-center gap-2">
            <input aria-label="Person's name" placeholder="Name" value={member.name} onChange={(e) => setMember((v) => ({ ...v, name: e.target.value }))} className={`${field} flex-[2_1_150px]`} />
            <input aria-label="Person's role" placeholder="Role (optional)" value={member.role} onChange={(e) => setMember((v) => ({ ...v, role: e.target.value }))} className={`${field} flex-[1_1_110px]`} />
            <input aria-label="New person's capacity hours" type="number" min={0} value={member.capacityHours} onChange={(e) => setMember((v) => ({ ...v, capacityHours: e.target.value }))} className={`${field} w-24`} />
            <button type="submit" className={btnPrimary}>Add person</button>
          </form>
        </section>

        <section aria-labelledby="cap-projects" className={`${card} p-4`}>
          <h2 id="cap-projects" className="mb-2 text-[15px] font-semibold text-ink">Projects</h2>
          {projects.length === 0 ? (
            <EmptyHint example="Reschedule flow, 120 hours needed, 110 assigned">Add the work competing for these hours.</EmptyHint>
          ) : (
            <ul aria-label="Projects" className="flex flex-col gap-2">
              {projects.map((p, i) => {
                const pct = projectPct(p);
                return (
                  <li key={p.id ?? i} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border border-line px-3 py-2.5">
                    <span className="min-w-0 flex-[1_1_150px] font-semibold text-ink">{p.name}</span>
                    <span className="flex min-w-[140px] flex-[2_1_160px] items-center gap-2">
                      <Bar pct={pct} tone="bg-accent" />
                      <span className="mono shrink-0 text-right text-sm text-ink-2">
                        {Number(p.allocatedHours) || 0} of {Number(p.totalHours) || 0}h
                      </span>
                    </span>
                    <button type="button" aria-label={`Remove ${p.name || `project ${i + 1}`}`} onClick={() => update((d) => ({ ...d, projects: arr(d.projects).filter((_, j) => j !== i) }))} className={removeBtn}>
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <form aria-label="Add a project" onSubmit={onAddProject} className="mt-3 flex flex-wrap items-center gap-2">
            <input aria-label="Project name" placeholder="Project" value={project.name} onChange={(e) => setProject((v) => ({ ...v, name: e.target.value }))} className={`${field} flex-[2_1_150px]`} />
            <input aria-label="Hours needed" type="number" min={0} placeholder="Hours needed" value={project.totalHours} onChange={(e) => setProject((v) => ({ ...v, totalHours: e.target.value }))} className={`${field} w-32`} />
            <input aria-label="Hours assigned" type="number" min={0} placeholder="Assigned" value={project.allocatedHours} onChange={(e) => setProject((v) => ({ ...v, allocatedHours: e.target.value }))} className={`${field} w-28`} />
            <button type="submit" className={btnPrimary}>Add project</button>
          </form>
        </section>
      </div>
    </FrameworkFrame>
  );
}
