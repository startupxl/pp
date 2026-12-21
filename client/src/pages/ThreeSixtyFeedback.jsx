import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint } from "../components/blocks";
import { btnGhost, btnSm, card } from "../components/ui";
import { JOHARI, PRIORITIES, analyzeFeedback, defaultData } from "./threeSixtyFeedback/model";

const COACH_ACTIONS = [
  { type: "add_johari", label: "Add to the window", payload: '{"area": one of ["open","blind","hidden"], "text": "the behaviour"}' },
  { type: "add_start_doing", label: "Add to start doing", payload: '{"text": "something to try", "priority": one of ["High","Medium","Low"]}' },
];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const arr = (v) => (Array.isArray(v) ? v : []);
const removeBtn = "grid h-7 w-7 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag";
const defaults = (stored) => ({ ...defaultData(), ...stored });
const STEPS = [
  { key: "scores", label: "Scores" },
  { key: "johari", label: "Johari window" },
  { key: "keepstart", label: "Keep and start" },
];

function AddRow({ label, placeholder, onAdd, children }) {
  const [text, setText] = useState("");
  return (
    <form
      aria-label={label}
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onAdd(text.trim());
        setText("");
      }}
      className="mt-2 flex flex-wrap gap-2"
    >
      <input aria-label={label} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} className={`${field} w-0 flex-[1_1_160px]`} />
      {children}
      <button type="submit" className={`${btnGhost} ${btnSm}`}>Add</button>
    </form>
  );
}

export default function ThreeSixtyFeedback() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const [picked, setPicked] = useState(null);
  const [priority, setPriority] = useState("Medium");
  const [source, setSource] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="three_sixty_feedback" loading={loading} error={error} onRetry={reload} />;

  const comps = arr(data.competencies);
  const johari = data.johari && typeof data.johari === "object" ? data.johari : {};
  const keep = arr(data.keepDoing);
  const start = arr(data.startDoing);
  const a = analyzeFeedback(data);
  const j = (d) => (d.johari && typeof d.johari === "object" ? d.johari : {});
  const setJohari = (key, fn) => update((d) => ({ ...d, johari: { ...j(d), [key]: fn(arr(j(d)[key])) } }));
  const addStart = (text, p) => update((d) => ({ ...d, startDoing: [...arr(d.startDoing), { id: `s${Date.now()}`, text, priority: p }] }));
  const steps = [
    { ...STEPS[0], done: comps.length > 0 },
    { ...STEPS[1], done: JOHARI.some((q) => arr(johari[q.key]).length > 0) },
    { ...STEPS[2], done: keep.length + start.length > 0 },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "scores";

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    const text = String(p.text || "").trim();
    if (!text) return false;
    if (s.action?.type === "add_johari" && JOHARI.some((q) => q.key === p.area)) {
      setJohari(p.area, (list) => [...list, text]);
      return true;
    }
    if (s.action?.type === "add_start_doing") {
      addStart(text, PRIORITIES.includes(p.priority) ? p.priority : "Medium");
      return true;
    }
    return false;
  }

  return (
    <FrameworkFrame
      tool="three_sixty_feedback"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`tsf-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Average score" value={a.hasContent ? `${a.avg} / 5` : "—"} sub={a.summary}>
          {a.balance && <p className="mt-2 text-[13px] text-line-2">{a.balance}</p>}
        </AnswerCard>

        <section id="tsf-scores" aria-labelledby="tsf-h-scores" className={`${card} scroll-mt-4 p-4`}>
          <h2 id="tsf-h-scores" className="mb-3 text-[15px] font-semibold text-ink">Scores</h2>
          <ul className="flex flex-col gap-3">
            {comps.map((c, i) => {
              const score = Number(c.score) || 0;
              return (
                <li key={c.id ?? i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                  <span className="text-sm font-semibold text-ink">{c.name}</span>
                  <span className="mono text-sm text-ink-2">{score.toFixed(1)}</span>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={0.1}
                    aria-label={`Score, ${c.name || `competency ${i + 1}`}`}
                    value={score}
                    onChange={(e) => update((d) => ({ ...d, competencies: arr(d.competencies).map((x, k) => (k === i ? { ...x, score: Number(e.target.value) } : x)) }))}
                    className="col-span-2 h-1.5 cursor-pointer accent-[var(--color-accent)]"
                  />
                </li>
              );
            })}
          </ul>
        </section>

        <section id="tsf-johari" aria-labelledby="tsf-h-johari" className="scroll-mt-4">
          <h2 id="tsf-h-johari" className="mb-2 text-[15px] font-semibold text-ink">Johari window</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {JOHARI.map((q) => {
              const items = arr(johari[q.key]);
              return (
                <section key={q.key} aria-labelledby={`tsf-j-${q.key}`} className={`${card} min-w-0 p-4`}>
                  <h3 id={`tsf-j-${q.key}`} className="text-sm font-semibold text-ink">{q.label}</h3>
                  <p className="text-[13px] text-ink-3">{q.hint}</p>
                  {items.length > 0 && (
                    <ul aria-label={`${q.label} notes`} className="mt-2 flex flex-col gap-1.5">
                      {items.map((t, i) => (
                        <li key={i} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5 text-sm text-ink">
                          <span className="min-w-0 flex-1">{t}</span>
                          <button type="button" aria-label={`Remove ${t}`} onClick={() => setJohari(q.key, (list) => list.filter((_, k) => k !== i))} className={removeBtn}>
                            <Icon name="close" className="text-[17px]" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <AddRow label={`Add to ${q.label}`} placeholder={q.key === "blind" ? "Behaviour others saw, e.g. interrupts in reviews" : "A behaviour"} onAdd={(t) => setJohari(q.key, (list) => [...list, t])} />
                </section>
              );
            })}
            <section aria-labelledby="tsf-j-unknown" className="min-w-0 rounded-[16px] border border-dashed border-line-2 p-4">
              <h3 id="tsf-j-unknown" className="text-sm font-semibold text-ink-2">Unknown</h3>
              <p className="text-[13px] text-ink-3">Not known to you or to others yet. New roles and stretch work bring it out, so there's nothing to write here.</p>
            </section>
          </div>
        </section>

        <section id="tsf-keepstart" aria-labelledby="tsf-h-keepstart" className="grid scroll-mt-4 gap-3 md:grid-cols-2">
          <h2 id="tsf-h-keepstart" className="sr-only">Keep and start</h2>
          <section aria-labelledby="tsf-keep" className={`${card} min-w-0 p-4`}>
            <h3 id="tsf-keep" className="text-sm font-semibold text-ink">Keep doing</h3>
            {keep.length === 0 ? (
              <EmptyHint example="Fixing rota gaps before anyone asks, from a peer" className="mt-1">Add the strengths people want to see more of.</EmptyHint>
            ) : (
              <ul aria-label="Keep doing" className="mt-2 flex flex-col gap-1.5">
                {keep.map((k, i) => (
                  <li key={k.id ?? i} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5 text-sm">
                    <span className="min-w-0 flex-1 text-ink">{k.text}</span>
                    {k.source && <span className="text-xs text-ink-3">{k.source}</span>}
                    <button type="button" aria-label={`Remove ${k.text || "item"}`} onClick={() => update((d) => ({ ...d, keepDoing: arr(d.keepDoing).filter((_, x) => x !== i) }))} className={removeBtn}>
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <AddRow
              label="Add to keep doing"
              placeholder="A strength to keep"
              onAdd={(t) => {
                update((d) => ({ ...d, keepDoing: [...arr(d.keepDoing), { id: `k${Date.now()}`, text: t, source: source.trim() || "Peer" }] }));
                setSource("");
              }}
            >
              <input aria-label="Who said it" placeholder="Who said it" value={source} onChange={(e) => setSource(e.target.value)} className={`${field} w-32`} />
            </AddRow>
          </section>
          <section aria-labelledby="tsf-start" className={`${card} min-w-0 p-4`}>
            <h3 id="tsf-start" className="text-sm font-semibold text-ink">Start doing</h3>
            {start.length === 0 ? (
              <EmptyHint example="Hold a monthly 1:1 with each nurse" className="mt-1">Add things you could try next week.</EmptyHint>
            ) : (
              <ul aria-label="Start doing" className="mt-2 flex flex-col gap-1.5">
                {start.map((s, i) => (
                  <li key={s.id ?? i} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5 text-sm">
                    <span className="min-w-0 flex-1 text-ink">{s.text}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.priority === "High" ? "bg-flag-tint text-flag" : s.priority === "Low" ? "bg-bg-soft text-ink-3" : "bg-warn-tint text-warn"}`}>{s.priority || "Medium"}</span>
                    <button type="button" aria-label={`Remove ${s.text || "item"}`} onClick={() => update((d) => ({ ...d, startDoing: arr(d.startDoing).filter((_, x) => x !== i) }))} className={removeBtn}>
                      <Icon name="close" className="text-[17px]" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <AddRow label="Add to start doing" placeholder="Something to try" onAdd={(t) => addStart(t, priority)}>
              <select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)} className={field}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </AddRow>
          </section>
        </section>
      </div>
    </FrameworkFrame>
  );
}
