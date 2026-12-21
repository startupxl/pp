import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card } from "../components/ui";
import { AnswerCard, CheckItems, ItemList, LineField, NumberField, Stat, Bar } from "../components/blocks";
import { pct } from "../lib/format";
import { analyzeInvestorRelations, withDefaults, DOC_TYPES } from "./investorRelations/model";

const COACH_ACTIONS = [
  { type: "add_update_section", label: "Add to the update", payload: '{"name": "section name", "note": "what goes in it"}' },
];

const RUNWAY_TEXT = { critical: "Critical: under 6 months", watch: "Watch: under 12 months", healthy: "Healthy" };
const RUNWAY_STYLE = { critical: "bg-flag-tint text-flag", watch: "bg-warn-tint text-ink", healthy: "bg-success-tint text-success-ink" };

const DOC_FIELDS = [
  { key: "name", label: "Name", type: "text", placeholder: "e.g. Q4 board deck" },
  { key: "type", label: "Type", type: "select", options: DOC_TYPES, width: "w-32 flex-none" },
];
const LOG_FIELDS = [
  { key: "name", label: "Name", type: "text", placeholder: "Who" },
  { key: "org", label: "Organisation", type: "text", placeholder: "Fund or company" },
  { key: "action", label: "What happened", type: "text", placeholder: "e.g. Asked for the data room" },
  { key: "date", label: "Date", type: "text", placeholder: "e.g. Nov 3", width: "w-32 flex-none" },
];

const list = (v) => (Array.isArray(v) ? v : []);

export default function InvestorRelations() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="investor_relations" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeInvestorRelations(data);
  const capTable = list(data.capTable);
  const total = Number(a.totalPct.toFixed(1));
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setList = (key) => (items) => update((d) => ({ ...d, [key]: items }));
  const setRow = (i, patch) => update((d) => ({ ...d, capTable: list(d.capTable).map((c, j) => (j === i ? { ...c, ...patch } : c)) }));
  const removeRow = (i) => update((d) => ({ ...d, capTable: list(d.capTable).filter((_, j) => j !== i) }));
  const addRow = () => update((d) => ({ ...d, capTable: [...list(d.capTable), { id: `c${Date.now()}`, holder: "", pct: 0 }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_update_section") return false;
    const p = s.action.payload || {};
    const name = String(p.name ?? "").trim();
    if (!name) return false;
    update((d) => ({ ...d, updateSections: [...list(d.updateSections), { id: `u${Date.now()}`, name, note: String(p.note ?? "").trim(), done: false }] }));
    return true;
  }

  return (
    <FrameworkFrame
      tool="investor_relations"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr]">
          <AnswerCard
            label="Investor update"
            value={`${a.updateProgress}%`}
            unit="ready"
            sub={a.sectionCount ? `${a.doneCount} of ${a.sectionCount} sections done.` : "Add the sections your update needs."}
            className="sm:col-span-2 xl:col-span-1"
          >
            <Bar value={a.updateProgress} tone="glow" className="mt-2" />
          </AnswerCard>
          <section aria-label="Runway" className={`${card} p-4`}>
            <p className="text-[13px] text-ink-3">Runway</p>
            <NumberField label="Runway (months)" suffix="months" value={data.runwayMonths} min="0" step="0.1" onChange={(runwayMonths) => set({ runwayMonths })} className="mt-1 w-40" />
            <p className="mt-2">
              {a.runwayFlag ? (
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${RUNWAY_STYLE[a.runwayFlag]}`}>{RUNWAY_TEXT[a.runwayFlag]}</span>
              ) : (
                <span className="text-xs text-ink-3">—</span>
              )}
            </p>
          </section>
          <Stat label="Founder ownership" value={pct(a.founderPct, 1)} sub={`Dilution risk: ${a.dilutionRisk}`} />
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-2">
          <section className={`${card} min-w-0 p-4`} aria-labelledby="ir-update">
            <h2 id="ir-update" className="text-[15px] font-bold text-ink">Monthly update</h2>
            <p className="mb-2 text-[13px] text-ink-3">Tick each section once it's written.</p>
            <CheckItems label="Update sections" items={list(data.updateSections)} onChange={setList("updateSections")} nameKey="name" hintKey="note" idPrefix="u" placeholder="e.g. Hiring" />
          </section>

          <section className={`${card} min-w-0 p-4`} aria-labelledby="ir-own">
            <h2 id="ir-own" className="mb-2 text-[15px] font-bold text-ink">Ownership</h2>
            <ul aria-label="Ownership" className="flex flex-col gap-1.5">
              {capTable.map((c, i) => {
                const name = String(c?.holder ?? "").trim() || `holder ${i + 1}`;
                return (
                  <li key={i} className="flex items-start gap-2">
                    <LineField label={`Holder ${i + 1}`} value={String(c?.holder ?? "")} onChange={(holder) => setRow(i, { holder })} className="w-0 flex-1" />
                    <NumberField label={`Ownership, ${name}`} suffix="%" value={c?.pct} step="0.1" onChange={(v) => setRow(i, { pct: v })} className="w-28 flex-none" />
                    <button
                      type="button"
                      aria-label={`Remove holder ${i + 1}`}
                      onClick={() => removeRow(i)}
                      className="grid h-9 w-8 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
                    >
                      <Icon name="close" className="text-[16px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <button type="button" onClick={addRow} className="inline-flex items-center gap-1.5 rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint">
                <Icon name="add" className="text-[18px]" /> Add holder
              </button>
              {capTable.length > 0 &&
                (Math.abs(total - 100) < 0.05 ? (
                  <p className="text-[13px] text-ink-3">Adds up to 100%.</p>
                ) : (
                  <p className="flex items-center gap-1 rounded-full bg-warn-tint px-2 py-0.5 text-[13px] text-ink">
                    <Icon name="warning" className="text-[16px]" /> Adds up to {total}%, not 100%.
                  </p>
                ))}
            </div>
          </section>

          <section className={`${card} min-w-0 p-4`} aria-labelledby="ir-docs">
            <h2 id="ir-docs" className="text-[15px] font-bold text-ink">Documents</h2>
            <p className="mb-2 text-[13px] text-ink-3">Names only. Files aren't stored here.</p>
            <ItemList label="Documents" itemLabel="document" items={list(data.documents)} onChange={setList("documents")} fields={DOC_FIELDS} nameKey="name" idPrefix="d" addLabel="Add document" empty="No documents listed yet." />
          </section>

          <section className={`${card} min-w-0 p-4`} aria-labelledby="ir-log">
            <h2 id="ir-log" className="text-[15px] font-bold text-ink">Investor log</h2>
            <p className="mb-2 text-[13px] text-ink-3">Note calls, requests and sign-offs so nothing slips.</p>
            <ItemList
              itemLabel="log entry"
              label="Investor log"
              items={list(data.activity)}
              onChange={setList("activity")}
              fields={LOG_FIELDS}
              nameKey="name"
              idPrefix="a"
              addLabel="Add to the log"
              empty="Nothing logged yet."
              emptyExample="Sarah Chen, Blue Chip Ventures: asked for the Q3 deck"
            />
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
