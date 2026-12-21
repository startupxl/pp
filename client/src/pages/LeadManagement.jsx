import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card } from "../components/ui";
import { AnswerCard, Bar, ItemList } from "../components/blocks";
import { coachText as text } from "../lib/coach";
import { SOURCES, STATUSES, analyzeLeads, withDefaults } from "./leads/model";

const COACH_ACTIONS = [
  { type: "add_lead", label: "Add this lead", payload: '{"name": "person", "company": "their company", "source": "LinkedIn|Referral|Organic|Other", "nextAction": "next step"}' },
];

const options = (values) => values.map((v) => ({ value: v, label: v }));
const FIELDS = [
  { key: "name", label: "Name", type: "text", placeholder: "Name" },
  { key: "company", label: "Company", type: "text", placeholder: "Company" },
  { key: "status", label: "Status", type: "select", options: options(STATUSES), width: "w-28 flex-none" },
  { key: "source", label: "Source", type: "select", options: options(SOURCES), width: "w-32 flex-none" },
  { key: "nextAction", label: "Next step", type: "text", placeholder: "Next step", width: "min-w-0 flex-[2] basis-56" },
];

const list = (v) => (Array.isArray(v) ? v : []);

export default function LeadManagement() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="lead_management" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeLeads(data);

  function applySuggestion(s) {
    if (s.action?.type !== "add_lead") return false;
    const p = s.action.payload || {};
    if (!text(p.name)) return false;
    const lead = { id: `l${Date.now()}`, name: text(p.name), company: text(p.company), status: "Warm", source: text(p.source) || "Other", nextAction: text(p.nextAction) };
    update((d) => ({ ...d, leads: [...list(d.leads), lead] }));
    return true;
  }

  const sub = a.total
    ? `${a.total} ${a.total === 1 ? "lead" : "leads"} in total.${a.topSource ? ` Top source: ${a.topSource}.` : ""}`
    : "Add your first lead.";

  return (
    <FrameworkFrame tool="lead_management" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <AnswerCard label="Hot leads" value={String(a.hotCount)} sub={sub} />
          <section className={`${card} p-4`} aria-labelledby="lm-sources">
            <h2 id="lm-sources" className="mb-2 text-[13px] text-ink-3">Where leads come from</h2>
            <ul aria-label="Leads by source" className="flex flex-col gap-1.5">
              {[...a.bySource, ...(a.unlisted ? [{ source: "Not listed", count: a.unlisted }] : [])].map((s) => (
                <li key={s.source} className="grid grid-cols-[72px_minmax(0,1fr)_24px] items-center gap-2 text-[13px]">
                  <span className="text-ink-2">{s.source}</span>
                  <Bar value={s.count} max={a.maxCount} />
                  <span className="mono text-right font-semibold text-ink">{s.count}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className={`${card} p-4`} aria-labelledby="lm-leads">
          <h2 id="lm-leads" className="mb-3 text-[15px] font-bold text-ink">Leads</h2>
          <ItemList
            label="Leads"
            itemLabel="lead"
            items={list(data.leads)}
            onChange={(leads) => update((d) => ({ ...d, leads }))}
            fields={FIELDS}
            blank={{ status: "Warm", source: "" }}
            idPrefix="l"
            addLabel="Add lead"
            empty="No leads yet."
            emptyExample="Priya Nair, Harbor Health, Hot, from a referral, send a quote"
          />
        </section>
      </div>
    </FrameworkFrame>
  );
}
