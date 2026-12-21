import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card, btn, btnSm } from "../components/ui";
import { AnswerCard, Bar, EmptyHint, ItemList, LineField, NumberField, RemoveButton, Stat } from "../components/blocks";
import { coachNumber, coachText } from "../lib/coach";
import { pct } from "../lib/format";
import { clampPct, num } from "../lib/num";
import { has } from "../lib/text";
import { analyzeAnalytics, cellShade, emptyWeek, setRetention, withDefaults } from "./productAnalytics/model";

const COACH_ACTIONS = [
  { type: "add_feature", label: "Track this feature", payload: '{"name": "the feature", "adoption": 0-100}' },
];

const FEATURE_FIELDS = [
  { key: "name", label: "Name", type: "text" },
  { key: "adoption", label: "Adoption", type: "number" },
];

const list = (v) => (Array.isArray(v) ? v : []);
const nameOf = (f) => (has(f.name) ? String(f.name).trim() : "Unnamed feature");
const count = (v) => num(v).toLocaleString("en-US");

export default function ProductAnalytics() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  // Columns shown even when no cohort has a number in them yet.
  const [minWeeks, setMinWeeks] = useState(1);

  if (loading || notFound || !data) return <FramePlaceholder tool="product_analytics" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeAnalytics(data);
  const ns = data.northStar || {};
  const days = list(data.dailyActive);
  const cohorts = list(data.cohorts);
  const weeks = Array.from({ length: Math.max(a.weekCount, minWeeks) }, (_, w) => w);

  const setStar = (patch) => update((d) => ({ ...d, northStar: { ...d.northStar, ...patch } }));
  const setDay = (i, value) => update((d) => ({ ...d, dailyActive: list(d.dailyActive).map((x, j) => (j === i ? { ...x, pct: value } : x)) }));
  const setCohort = (i, change) => update((d) => ({ ...d, cohorts: list(d.cohorts).map((c, j) => (j === i ? { ...c, ...change(c) } : c)) }));
  const removeCohort = (i) => update((d) => ({ ...d, cohorts: list(d.cohorts).filter((_, j) => j !== i) }));
  const addCohort = () => update((d) => ({ ...d, cohorts: [...list(d.cohorts), { id: `co${Date.now()}`, label: "", size: 0, retention: [100] }] }));
  const setCell = (i, week, v) => {
    setMinWeeks(weeks.length); // clearing the last cell mustn't remove the column being typed in
    setCohort(i, (c) => ({ retention: setRetention(c?.retention, week, v === "" ? "" : clampPct(v)) }));
  };

  function applySuggestion(s) {
    if (s.action?.type !== "add_feature") return false;
    const p = s.action.payload || {};
    const name = coachText(p.name);
    const adoption = coachNumber(p.adoption, 0);
    if (!name || adoption === null) return false;
    update((d) => ({ ...d, features: [...list(d.features), { id: `f${Date.now()}`, name, adoption: clampPct(adoption) }] }));
    return true;
  }

  const hasTarget = num(ns.target) > 0;
  const metric = has(ns.label) ? ` ${String(ns.label).trim()}.` : "";

  return (
    <FrameworkFrame tool="product_analytics" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <AnswerCard
            label="North star"
            value={hasTarget ? `${count(ns.current)} of ${count(ns.target)}` : count(ns.current)}
            sub={hasTarget ? `${pct(a.northStarPct)} of the way there.${metric}` : "Set a target to see how close you are."}
            className="sm:col-span-2 lg:col-span-1"
          >
            {hasTarget && <Bar value={a.northStarPct} tone="glow" className="mt-3" />}
          </AnswerCard>
          <Stat label="Average daily active" value={pct(a.avgDau)} sub="across the week" />
          <Stat label="Week 1 retention" value={pct(a.avgWk1Retention)} sub="average across cohorts" />
        </div>

        <div className="grid items-start gap-4 md:grid-cols-2">
          <section className={`${card} p-4`} aria-labelledby="pa-star">
            <h2 id="pa-star" className="text-[15px] font-bold text-ink">Your north star</h2>
            <p className="mb-3 text-[13px] text-ink-3">The one number that shows customers are getting value.</p>
            <LineField label="North star metric" value={String(ns.label ?? "")} placeholder="e.g. Invoices sent by customers" onChange={(label) => setStar({ label })} className="w-full" />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <p aria-hidden="true" className="mb-1 text-xs text-ink-3">Current</p>
                <NumberField label="Current" min="0" value={ns.current} onChange={(current) => setStar({ current })} />
              </div>
              <div>
                <p aria-hidden="true" className="mb-1 text-xs text-ink-3">Target</p>
                <NumberField label="Target" min="0" value={ns.target} onChange={(target) => setStar({ target })} />
              </div>
            </div>
          </section>

          <section className={`${card} p-4`} aria-labelledby="pa-days">
            <h2 id="pa-days" className="text-[15px] font-bold text-ink">Daily active</h2>
            <p className="mb-3 text-[13px] text-ink-3">Share of your users who were active each day.</p>
            {days.length === 0 ? (
              <>
                <EmptyHint>No days recorded.</EmptyHint>
                <button type="button" onClick={() => update((d) => ({ ...d, dailyActive: emptyWeek() }))} className={`${btn} ${btnSm} mt-3`}>
                  <Icon name="add" className="text-[16px]" /> Add a week
                </button>
              </>
            ) : (
              <ul aria-label="Daily active by day" className="flex flex-col gap-1.5">
                {days.map((d, i) => {
                  const day = has(d?.day) ? String(d.day) : `Day ${i + 1}`;
                  return (
                    <li key={i} className="grid grid-cols-[40px_minmax(0,1fr)_88px] items-center gap-3 text-[13px]">
                      <span className="text-ink-2">{day}</span>
                      <Bar value={num(d?.pct)} />
                      <NumberField label={`Daily active, ${day}`} suffix="%" min="0" max="100" allowBlank value={d?.pct} onChange={(v) => setDay(i, v === "" ? "" : clampPct(v))} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section className={`${card} p-4`} aria-labelledby="pa-cohorts">
          <h2 id="pa-cohorts" className="text-[15px] font-bold text-ink">Retention by cohort</h2>
          <p className="mb-3 text-[13px] text-ink-3">Of the people who joined together, how many were still active each week, in %. Week 0 is the week they joined.</p>
          {cohorts.length === 0 ? (
            <EmptyHint example="people who joined the week of 2 October">Add your first cohort.</EmptyHint>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="border-separate border-spacing-1 text-sm">
                <thead>
                  <tr className="text-left text-xs text-ink-3">
                    <th scope="col" className="min-w-[120px] font-normal">Joined</th>
                    <th scope="col" className="min-w-[92px] font-normal">People</th>
                    {weeks.map((w) => (
                      <th key={w} scope="col" className="min-w-[76px] font-normal">Week {w}</th>
                    ))}
                    <th scope="col" className="w-8 font-normal"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {cohorts.map((c, i) => {
                    const n = i + 1;
                    const retention = list(c?.retention);
                    return (
                      <tr key={i}>
                        <th scope="row" className="text-left font-normal">
                          <LineField label={`Cohort ${n}`} value={String(c?.label ?? "")} placeholder="e.g. Oct 02" onChange={(label) => setCohort(i, () => ({ label }))} className="block w-full" />
                        </th>
                        <td>
                          <NumberField label={`Size, cohort ${n}`} min="0" value={c?.size} onChange={(size) => setCohort(i, () => ({ size }))} />
                        </td>
                        {weeks.map((w) => (
                          <td key={w} className={`rounded-[12px] p-1 ${cellShade(retention[w])}`}>
                            <NumberField label={`Cohort ${n}, week ${w}`} min="0" max="100" allowBlank value={retention[w]} onChange={(v) => setCell(i, w, v)} />
                          </td>
                        ))}
                        <td>
                          <RemoveButton label={`Remove cohort ${n}`} onClick={() => removeCohort(i)} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={addCohort} className={`${btn} ${btnSm}`}>
              <Icon name="add" className="text-[16px]" /> Add cohort
            </button>
            {cohorts.length > 0 && (
              <button type="button" onClick={() => setMinWeeks(weeks.length + 1)} className={`${btn} ${btnSm}`}>
                <Icon name="add" className="text-[16px]" /> Add week
              </button>
            )}
          </div>
        </section>

        <section className={`${card} p-4`} aria-labelledby="pa-features">
          <h2 id="pa-features" className="text-[15px] font-bold text-ink">Feature adoption</h2>
          <p className="mb-3 text-[13px] text-ink-3">
            {a.topFeature && a.topFeature !== a.laggingFeature
              ? `Most used: ${nameOf(a.topFeature)} (${pct(num(a.topFeature.adoption))}). Least used: ${nameOf(a.laggingFeature)} (${pct(num(a.laggingFeature.adoption))}).`
              : "Share of your users who use each feature."}
          </p>
          <ItemList
            label="Features"
            itemLabel="feature"
            items={list(data.features)}
            onChange={(features) => update((d) => ({ ...d, features }))}
            fields={FEATURE_FIELDS}
            idPrefix="f"
            addLabel="Add feature"
            empty="No features yet."
            emptyExample="Payment reminders, used by 64%"
            renderItem={(f, i, setItem) => (
              <div className="grid w-full grid-cols-[minmax(0,1fr)_92px] items-center gap-x-3 gap-y-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_92px]">
                <LineField label={`Name, feature ${i + 1}`} value={String(f?.name ?? "")} placeholder="Name the feature" onChange={(name) => setItem({ name })} className="w-full" />
                <Bar value={num(f?.adoption)} className="order-last col-span-2 md:order-none md:col-span-1" />
                <NumberField label={`Adoption, feature ${i + 1}`} suffix="%" min="0" max="100" value={f?.adoption} onChange={(v) => setItem({ adoption: clampPct(v) })} />
              </div>
            )}
          />
        </section>
      </div>
    </FrameworkFrame>
  );
}
