import { useId, useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import { AnswerCard, LineField } from "../components/blocks";
import { card } from "../components/ui";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { appendText } from "../lib/text";
import { analyzeTST, withDefaults } from "./tellShowTell/model";

const COACH_ACTIONS = [
  {
    type: "add_takeaway",
    label: "Add as a takeaway",
    payload: '{"text": "the takeaway"}',
  },
  {
    type: "add_evidence",
    label: "Add to evidence",
    payload: '{"text": "the proof, demo or visual"}',
  },
];

const SECTION_IDS = { tell: "tst-tell", show: "tst-show", again: "tst-again" };
const area =
  "min-h-[4.5rem] w-full resize-y [field-sizing:content] rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function Phase({ id, n, title, hint, children }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className={`${card} flex scroll-mt-4 flex-col gap-3 p-4`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-accent-tint text-sm font-extrabold text-accent"
        >
          {n}
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-h`} className="text-[15px] font-bold text-ink">
            {title}
          </h2>
          <p className="text-[13px] text-ink-3">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function TextArea({ label, value, onChange, rows = 3, placeholder }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={area}
      />
    </div>
  );
}

function Lines({ heading, label, items, onChange, placeholder }) {
  const hid = useId();
  return (
    <div className="flex flex-col gap-1">
      <p id={hid} className="text-sm font-semibold text-ink">
        {heading}
      </p>
      <ol aria-labelledby={hid} className="flex flex-col gap-2">
        {items.map((v, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="mono w-5 shrink-0 text-right text-[13px] text-ink-3">
              {i + 1}
            </span>
            <LineField
              label={`${label} ${i + 1}`}
              value={String(v ?? "")}
              placeholder={placeholder}
              onChange={(text) => onChange(i, text)}
              className="flex-1"
            />
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function TellShowTell() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } =
    useFrameworkDoc({ id, defaults: withDefaults });
  const [picked, setPicked] = useState(null);

  if (loading || notFound || !data)
    return <FramePlaceholder tool="tell_show_tell" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeTST(data);
  const checklist = data.checklist;
  const steps = [
    { key: "tell", label: "Tell", done: a.hookFilled && a.agendaFilled >= 2 },
    {
      key: "show",
      label: "Show",
      done: a.evidenceFilled && a.checklistDone === checklist.length,
    },
    {
      key: "again",
      label: "Tell again",
      done: a.takeawaysFilled >= 3 && a.ctaFilled,
    },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "tell";

  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setItem = (key) => (i, text) =>
    update((d) => ({
      ...d,
      [key]: d[key].map((x, j) => (j === i ? text : x)),
    }));

  function applySuggestion(s) {
    const text = String(s.action?.payload?.text || "").trim();
    if (!text) return false;
    if (s.action?.type === "add_takeaway") {
      update((d) => {
        const at = d.takeaways.findIndex((t) => !String(t ?? "").trim());
        return {
          ...d,
          takeaways:
            at === -1
              ? [...d.takeaways, text]
              : d.takeaways.map((t, j) => (j === at ? text : t)),
        };
      });
      return true;
    }
    if (s.action?.type === "add_evidence") {
      update((d) => ({
        ...d,
        evidenceNotes: appendText(d.evidenceNotes, text),
      }));
      return true;
    }
    return false;
  }

  return (
    <FrameworkFrame
      tool="tell_show_tell"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(key) => {
        setPicked(key);
        document
          .getElementById(SECTION_IDS[key])
          ?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Readiness"
          value={`${a.readiness}%`}
          sub={
            a.missing.length
              ? `Still missing: ${a.missing.join(", ")}.`
              : "Ready to deliver."
          }
        >
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-glow-1"
              style={{ width: `${a.readiness}%` }}
            />
          </div>
        </AnswerCard>

        <Phase
          id={SECTION_IDS.tell}
          n="1"
          title="Tell them what's coming"
          hint="Open with why it matters to them, then name the two things you'll cover."
        >
          <TextArea
            label="Hook"
            rows={2}
            value={data.hook}
            onChange={(v) => set({ hook: v })}
            placeholder="One sentence on what they'll get out of the next 20 minutes"
          />
          <Lines
            heading="Agenda"
            label="Agenda point"
            items={data.agendaPoints}
            onChange={setItem("agendaPoints")}
            placeholder="What you'll cover"
          />
        </Phase>

        <Phase
          id={SECTION_IDS.show}
          n="2"
          title="Show them"
          hint="Prove it: a demo, a chart, a customer story. Then check you're ready."
        >
          <TextArea
            label="Evidence and visuals"
            rows={4}
            value={data.evidenceNotes}
            onChange={(v) => set({ evidenceNotes: v })}
            placeholder="What you'll show, and the numbers behind it"
          />
          <ul className="flex flex-col divide-y divide-line rounded-[10px] border border-line">
            {checklist.map((c, i) => {
              const cid = `tst-check-${i}`;
              return (
                <li key={i} className="flex items-start gap-3 px-3 py-2.5">
                  <input
                    id={cid}
                    type="checkbox"
                    checked={Boolean(c?.done)}
                    onChange={() =>
                      set({
                        checklist: checklist.map((x, j) =>
                          j === i ? { ...x, done: !x?.done } : x,
                        ),
                      })
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
                  />
                  <span className="min-w-0">
                    <label
                      htmlFor={cid}
                      className="block text-sm font-semibold text-ink"
                    >
                      {c?.label || `Check ${i + 1}`}
                    </label>
                    {c?.hint && (
                      <span className="block text-[13px] text-ink-3">
                        {c.hint}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </Phase>

        <Phase
          id={SECTION_IDS.again}
          n="3"
          title="Tell them again"
          hint="Repeat the three things to remember, then ask for one action."
        >
          <Lines
            heading="Takeaways"
            label="Takeaway"
            items={data.takeaways}
            onChange={setItem("takeaways")}
            placeholder="One thing they should remember"
          />
          <TextArea
            label="Call to action"
            rows={2}
            value={data.cta}
            onChange={(v) => set({ cta: v })}
            placeholder="The one thing they should do next"
          />
        </Phase>
      </div>
    </FrameworkFrame>
  );
}
