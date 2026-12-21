import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card } from "../components/ui";
import { AnswerCard, Bar, ItemList } from "../components/blocks";
import { coachText } from "../lib/coach";
import { isDate } from "../lib/date";
import { pct } from "../lib/format";
import { CHANNELS, STATUSES, analyzeCalendar, isChannel, withDefaults } from "./contentCalendar/model";

const COACH_ACTIONS = [
  { type: "add_item", label: "Add to the calendar", payload: '{"title": "the piece", "channel": "blog|social|email|video", "date": "YYYY-MM-DD or empty"}' },
];

const options = (items) => items.map((x) => ({ value: x.id, label: x.label }));
const OBJECTIVE_FIELDS = [
  { key: "title", label: "Title", type: "text", placeholder: "Objective" },
  { key: "description", label: "What it means", type: "textarea", placeholder: "What it means", width: "min-w-0 flex-[2] basis-56" },
];
const PIECE_FIELDS = [
  { key: "title", label: "Title", type: "text", placeholder: "Title", width: "min-w-0 flex-[2] basis-56" },
  { key: "channel", label: "Channel", type: "select", options: options(CHANNELS), width: "w-28 flex-none" },
  { key: "status", label: "Status", type: "select", options: options(STATUSES), width: "w-32 flex-none" },
  { key: "date", label: "Date", type: "date", width: "w-40 flex-none" },
];

const list = (v) => (Array.isArray(v) ? v : []);

export default function ContentCalendar() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="content_calendar" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeCalendar(data);
  const maxCount = Math.max(1, a.unlisted, ...a.byChannel.map((c) => c.count));
  const set = (patch) => update((d) => ({ ...d, ...patch }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_item") return false;
    const p = s.action.payload || {};
    const name = coachText(p.title);
    if (!name || !isChannel(p.channel)) return false;
    const date = isDate(p.date) ? p.date : "";
    update((d) => ({ ...d, items: [...list(d.items), { id: `i${Date.now()}`, title: name, channel: p.channel, date, status: "draft" }] }));
    return true;
  }

  return (
    <FrameworkFrame tool="content_calendar" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <AnswerCard
            label="Published"
            value={pct(a.completion)}
            sub={a.total ? `${a.published} of ${a.total} ${a.total === 1 ? "piece" : "pieces"} published. ${a.scheduled} scheduled, ${a.draft} in draft.` : "Add your first piece below."}
          />
          <section className={`${card} p-4`} aria-labelledby="cc-mix">
            <h2 id="cc-mix" className="mb-2 text-[13px] text-ink-3">Channel mix</h2>
            <ul aria-label="Pieces by channel" className="flex flex-col gap-1.5">
              {[...a.byChannel, ...(a.unlisted ? [{ id: "unlisted", label: "Not listed", count: a.unlisted }] : [])].map((c) => (
                <li key={c.id} className="grid grid-cols-[72px_minmax(0,1fr)_24px] items-center gap-2 text-[13px]">
                  <span className="text-ink-2">{c.label}</span>
                  <Bar value={c.count} max={maxCount} />
                  <span className="mono text-right font-semibold text-ink">{c.count}</span>
                </li>
              ))}
            </ul>
            {a.busiestChannel && <p className="mt-2 text-xs text-ink-3">{`Most pieces: ${a.busiestChannel}.`}</p>}
          </section>
        </div>

        <section className={`${card} p-4`} aria-labelledby="cc-objectives">
          <h2 id="cc-objectives" className="mb-3 text-[15px] font-bold text-ink">Objectives</h2>
          <ItemList
            label="Objectives"
            itemLabel="objective"
            items={list(data.objectives)}
            onChange={(objectives) => set({ objectives })}
            fields={OBJECTIVE_FIELDS}
            idPrefix="o"
            addLabel="Add objective"
            empty="What is this content for?"
            emptyExample="Launch the reports feature: get 50 sign-ups in the first week"
          />
        </section>

        <section className={`${card} p-4`} aria-labelledby="cc-pieces">
          <h2 id="cc-pieces" className="mb-3 text-[15px] font-bold text-ink">Pieces</h2>
          <ItemList
            label="Pieces"
            itemLabel="piece"
            items={list(data.items)}
            onChange={(items) => set({ items })}
            fields={PIECE_FIELDS}
            idPrefix="i"
            addLabel="Add piece"
            empty="Nothing planned yet."
            emptyExample="Hiring your first employee, a blog post for 6 January"
          />
        </section>
      </div>
    </FrameworkFrame>
  );
}
