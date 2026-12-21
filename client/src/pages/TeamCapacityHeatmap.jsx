import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { card } from "../components/ui";
import { AnswerCard, EmptyHint, LineField, NumberField } from "../components/blocks";
import { analyzeCapacity, cellTier, withDefaults } from "./teamCapacity/model";

const COACH_ACTIONS = [
  { type: "add_department", label: "Add this team", payload: '{"name": "team name", "capacityHours": 40}' },
];

const CELL_STYLE = { Over: "bg-flag-tint", Full: "bg-warn-tint", "": "" };
const CELL_TEXT = { Over: "text-flag", Full: "text-ink", "": "" };
const list = (v) => (Array.isArray(v) ? v : []);
const teamName = (d, i) => String(d?.name ?? "").trim() || `Team ${i + 1}`;
const weekName = (w, j) => String(w ?? "").trim() || `Week ${j + 1}`;

function RemoveButton({ label, onClick, small }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className={`grid ${small ? "h-6 w-6" : "h-8 w-8"} flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag`}>
      <Icon name="close" className={small ? "text-[14px]" : "text-[17px]"} />
    </button>
  );
}

export default function TeamCapacityHeatmap() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="team_capacity_heatmap" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeCapacity(data);
  const weeks = list(data.weeks);
  const departments = list(data.departments);
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setDept = (i, patch) => update((d) => ({ ...d, departments: list(d.departments).map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const setHours = (i, w, v) =>
    update((d) => ({
      ...d,
      departments: list(d.departments).map((x, j) => {
        if (j !== i) return x;
        const hours = [...list(x?.hours)];
        while (hours.length <= w) hours.push(0);
        hours[w] = v;
        return { ...x, hours };
      }),
    }));
  const removeDept = (i) => update((d) => ({ ...d, departments: list(d.departments).filter((_, j) => j !== i) }));
  const addDept = (name = "", capacityHours = 40) =>
    update((d) => ({ ...d, departments: [...list(d.departments), { id: `dep${Date.now()}`, name, capacityHours, hours: list(d.weeks).map(() => 0) }] }));
  const setWeek = (w, label) => update((d) => ({ ...d, weeks: list(d.weeks).map((x, j) => (j === w ? label : x)) }));
  const addWeek = () =>
    update((d) => {
      const weeks = list(d.weeks);
      let n = weeks.length + 1;
      while (weeks.includes(`Wk ${n}`)) n += 1;
      // Pad each team's hours to the current week count first, so the new 0 lands under the new week.
      const pad = (hours) => [...hours, ...Array(Math.max(0, weeks.length - hours.length)).fill(0)];
      return {
        ...d,
        weeks: [...weeks, `Wk ${n}`],
        departments: list(d.departments).map((x) => ({ ...x, hours: [...pad(list(x?.hours)), 0] })),
      };
    });
  const removeWeek = (w) =>
    update((d) => ({
      ...d,
      weeks: list(d.weeks).filter((_, j) => j !== w),
      departments: list(d.departments).map((x) => (Array.isArray(x?.hours) ? { ...x, hours: x.hours.filter((_, j) => j !== w) } : x)),
    }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_department") return false;
    const p = s.action.payload || {};
    const name = coachText(p.name);
    const hours = coachNumber(p.capacityHours, 40);
    if (!name || hours === null) return false;
    addDept(name, hours || 40);
    return true;
  }

  const top = a.overloaded[0];

  return (
    <FrameworkFrame
      tool="team_capacity_heatmap"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
          <AnswerCard
            label="Team utilisation"
            value={`${a.globalUtilization}%`}
            unit="of capacity"
            sub={top ? `Most stretched: ${teamName(top, a.withAvg.indexOf(top))} at ${Math.round(top.utilization)}% of capacity.` : departments.length ? "No team is over capacity." : "Add a team to see how loaded it is."}
            className="sm:col-span-2 xl:col-span-1"
          />
          <section aria-labelledby="tc-open" className={`${card} p-4`}>
            <p id="tc-open" className="text-[13px] text-ink-3">Hiring now</p>
            <NumberField label="Open roles" value={data.openHeadcount} min="0" onChange={(openHeadcount) => set({ openHeadcount })} className="mt-1 w-32" />
            <p className="mt-1 text-xs text-ink-3">open roles</p>
          </section>
          <section aria-label="Projected gap" className={`${card} p-4`}>
            <p className="text-[13px] text-ink-3">Projected gap</p>
            <NumberField label="Projected gap (roles)" suffix="roles" value={data.projectedGapRoles} min="0" onChange={(projectedGapRoles) => set({ projectedGapRoles })} className="mt-1 w-32" />
            <p className="mt-1 text-xs text-ink-3">roles you'll need beyond those</p>
          </section>
        </div>

        <section className={`${card} min-w-0 p-4`} aria-labelledby="tc-grid">
          <h2 id="tc-grid" className="text-[15px] font-bold text-ink">Booked hours by week</h2>
          <p className="mb-3 text-[13px] text-ink-3">Capacity is the hours a team can really work in a week, after meetings and leave. "Full" is 100% or more, "Over" is 120% or more.</p>
          {departments.length === 0 ? (
            <EmptyHint example="Engineering: 45 hours a week">Add your first team.</EmptyHint>
          ) : (
            <div className="relative overflow-x-auto pb-1">
              <table className="w-full min-w-[720px] border-separate border-spacing-1 text-sm">
                <thead>
                  <tr className="text-left text-xs text-ink-3">
                    <th className="min-w-[170px] font-normal">Team</th>
                    <th className="w-[110px] font-normal">Capacity a week</th>
                    {weeks.map((w, j) => (
                      <th key={j} className="w-[96px] font-normal">
                        <div className="flex items-center gap-0.5">
                          <LineField label={`Week ${j + 1} label`} value={String(w ?? "")} onChange={(v) => setWeek(j, v)} className="w-0 flex-1 border-transparent px-1 text-xs hover:border-line" />
                          <RemoveButton small label={`Remove week ${j + 1}`} onClick={() => removeWeek(j)} />
                        </div>
                      </th>
                    ))}
                    <th className="w-[70px] text-right font-normal">Average</th>
                    <th className="w-8 font-normal"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((d, i) => {
                    const name = teamName(d, i);
                    const hours = list(d?.hours);
                    const util = a.withAvg[i].utilization;
                    return (
                      <tr key={i}>
                        <th scope="row" className="text-left font-normal">
                          <LineField label={`Department ${i + 1}`} value={String(d?.name ?? "")} onChange={(v) => setDept(i, { name: v })} className="w-full" />
                        </th>
                        <td>
                          <NumberField label={`Capacity per week, ${name}`} suffix="h" value={d?.capacityHours} min="0" onChange={(capacityHours) => setDept(i, { capacityHours })} />
                        </td>
                        {weeks.map((w, j) => {
                          const tier = hours[j] === undefined ? "" : cellTier(hours[j], d?.capacityHours);
                          return (
                            <td key={j} className={`rounded-[10px] p-1 ${CELL_STYLE[tier]}`}>
                              <NumberField label={`${name}, ${weekName(w, j)} hours`} value={hours[j]} min="0" onChange={(v) => setHours(i, j, v)} className="bg-bg" />
                              {tier && <span className={`mt-0.5 block text-center text-[11px] font-semibold ${CELL_TEXT[tier]}`}>{tier}</span>}
                            </td>
                          );
                        })}
                        <td className={`mono text-right font-semibold ${util > 100 ? "text-flag" : "text-ink"}`}>{Math.round(util)}%</td>
                        <td>
                          <RemoveButton label={`Remove team ${i + 1}`} onClick={() => removeDept(i)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => addDept()} className="inline-flex items-center gap-1.5 rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint">
              <Icon name="add" className="text-[18px]" /> Add department
            </button>
            <button type="button" onClick={addWeek} className="inline-flex items-center gap-1.5 rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint">
              <Icon name="add" className="text-[18px]" /> Add week
            </button>
          </div>
        </section>
      </div>
    </FrameworkFrame>
  );
}
