import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { useKeepFocus } from "../hooks/useKeepFocus";
import { card, btn, btnSm, field } from "../components/ui";
import { AnswerCard, LineField, NumberField, RemoveButton, SelectField, Stat } from "../components/blocks";
import { pct } from "../lib/format";
import { coachNumber, coachText } from "../lib/coach";
import { num } from "../lib/num";
import { COLUMNS, PRESSURE_TEXT, analyzeMoscow, isColumn, withDefaults } from "./moscow/model";

const COACH_ACTIONS = [
  { type: "add_task", label: "Add this item", payload: '{"title": "the item", "column": "must|should|could|wont", "category": "team or area", "hours": 0}' },
];

const OPTIONS = COLUMNS.map((c) => ({ value: c.key, label: c.label }));
const list = (v) => (Array.isArray(v) ? v : []);
const hoursText = (h) => `${h.toLocaleString("en-US")} ${h === 1 ? "hour" : "hours"}`;

function Item({ item, onChange, onMove, onRemove }) {
  const n = item.index + 1;
  return (
    <li className="flex flex-col gap-2 rounded-[12px] border border-line bg-bg p-2.5">
      <div className="flex items-start gap-1">
        <LineField label={`Item ${n}`} value={String(item.title ?? "")} placeholder="Name the item" onChange={(title) => onChange({ title })} className="flex-1 font-semibold" />
        <RemoveButton label={`Remove item ${n}`} onClick={onRemove} />
      </div>
      <div className="grid grid-cols-2 gap-2 xl:grid-cols-1">
        <LineField label={`Category, item ${n}`} value={String(item.category ?? "")} placeholder="Category" onChange={(category) => onChange({ category })} className="w-full text-ink-2" />
        <NumberField label={`Hours, item ${n}`} suffix="hours" min="0" value={item.hours} onChange={(hours) => onChange({ hours })} />
      </div>
      <SelectField id={`moscow-priority-${item.index}`} label={`Priority, item ${n}`} value={item.column} options={OPTIONS} onChange={onMove} />
    </li>
  );
}

function AddItem({ column, onAdd }) {
  const blank = { title: "", category: "", hours: "" };
  const [d, setD] = useState(blank);
  const name = `New ${column.label.toLowerCase()}`;
  return (
    <form
      aria-label={`Add a ${column.label.toLowerCase()}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!d.title.trim()) return;
        onAdd({ column: column.key, category: d.category.trim() || "General", title: d.title.trim(), hours: num(d.hours) });
        setD(blank);
      }}
      className="mt-3 flex flex-col gap-2 border-t border-line pt-3"
    >
      <input aria-label={name} placeholder="New item" value={d.title} onChange={(e) => setD((v) => ({ ...v, title: e.target.value }))} className={`${field} w-full`} />
      <div className="grid grid-cols-2 gap-2">
        <input aria-label={`${name}, category`} placeholder="Category" value={d.category} onChange={(e) => setD((v) => ({ ...v, category: e.target.value }))} className={field} />
        <NumberField label={`${name}, hours`} placeholder="Hours" min="0" value={d.hours} keepString onChange={(hours) => setD((v) => ({ ...v, hours }))} />
      </div>
      <button type="submit" aria-label={`Add to ${column.label}`} className={`${btn} ${btnSm}`}>
        <Icon name="add" className="text-[16px]" /> Add
      </button>
    </form>
  );
}

export default function MoscowPrioritization() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });
  const keepFocus = useKeepFocus();

  if (loading || notFound || !data) return <FramePlaceholder tool="moscow_prioritization" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeMoscow(data);
  const setAt = (i, patch) => update((d) => ({ ...d, tasks: list(d.tasks).map((t, j) => (j === i ? { ...t, ...patch } : t)) }));
  const removeAt = (i) => update((d) => ({ ...d, tasks: list(d.tasks).filter((_, j) => j !== i) }));
  const add = (item) => update((d) => ({ ...d, tasks: [...list(d.tasks), { id: `t${Date.now()}`, ...item }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_task") return false;
    const p = s.action.payload || {};
    const name = coachText(p.title);
    if (!name || !isColumn(p.column)) return false;
    const hours = coachNumber(p.hours, 0);
    if (hours === null) return false;
    add({ column: p.column, category: coachText(p.category) || "General", title: name, hours });
    return true;
  }

  const renderItem = (item) => (
    <Item
      key={item.index}
      item={item}
      onChange={(patch) => setAt(item.index, patch)}
      onMove={(column) => {
        keepFocus(`moscow-priority-${item.index}`);
        setAt(item.index, { column });
      }}
      onRemove={() => removeAt(item.index)}
    />
  );
  const share = pct(a.mustPct);

  return (
    <FrameworkFrame tool="moscow_prioritization" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <AnswerCard label="Must-have share" value={share} sub={a.totalHours > 0 ? PRESSURE_TEXT[a.pressure](share) : "Add items with hours to see how much of the work is must-have."} />
          <Stat label="Total hours" value={a.totalHours.toLocaleString("en-US")} sub="across every priority" />
        </div>

        <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((c) => {
            const { items, hours } = a.byColumn[c.key];
            return (
              <section key={c.key} aria-label={c.label} className={`${card} bg-bg-soft p-3`}>
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <h2 className="text-[15px] font-bold text-ink">{c.label}</h2>
                  <span className="mono text-xs text-ink-2">{hoursText(hours)}</span>
                </div>
                {items.length > 0 ? <ul className="flex flex-col gap-2">{items.map(renderItem)}</ul> : <p className="text-[13px] text-ink-3">Nothing here yet.</p>}
                <AddItem column={c} onAdd={add} />
              </section>
            );
          })}
        </div>

        {a.other.length > 0 && (
          <section aria-label="Other priority" className={`${card} bg-bg-soft p-3`}>
            <h2 className="text-[15px] font-bold text-ink">Other priority</h2>
            <p className="mb-2 text-[13px] text-ink-3">These have a priority that isn't one of the four. Choose one to move them.</p>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{a.other.map(renderItem)}</ul>
          </section>
        )}
      </div>
    </FrameworkFrame>
  );
}
