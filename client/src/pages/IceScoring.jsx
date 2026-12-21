import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card, btn, btnSm, field } from "../components/ui";
import { AnswerCard, Bar, EmptyHint, LineField, NumberField, RemoveButton } from "../components/blocks";
import { coachNumber, coachText } from "../lib/coach";
import { clamp } from "../lib/num";
import { has } from "../lib/text";
import { analyzeIce, withDefaults } from "./iceScoring/model";

const COACH_ACTIONS = [
  { type: "add_initiative", label: "Add this idea", payload: '{"name": "the idea", "impact": 1-10, "confidence": 1-10, "ease": 1-10}' },
];

const SCORES = [
  { key: "impact", label: "Impact" },
  { key: "confidence", label: "Confidence" },
  { key: "ease", label: "Ease" },
];

const list = (v) => (Array.isArray(v) ? v : []);
const nameOf = (i) => (has(i.name) ? String(i.name).trim() : `Initiative ${i.index + 1}`);

function AddInitiative({ onAdd }) {
  const [name, setName] = useState("");
  return (
    <form
      aria-label="Add an initiative"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onAdd(name.trim());
        setName("");
      }}
      className="mt-4 flex gap-2"
    >
      <input aria-label="New initiative" placeholder="e.g. Offer an annual plan" value={name} onChange={(e) => setName(e.target.value)} className={`${field} flex-1`} />
      <button type="submit" className={`${btn} ${btnSm}`}>
        <Icon name="add" className="text-[16px]" /> Add initiative
      </button>
    </form>
  );
}

export default function IceScoring() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="ice_scoring" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeIce(data);
  const top = a.sorted[0];

  const setAt = (i, patch) => update((d) => ({ ...d, initiatives: list(d.initiatives).map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const removeAt = (i) => update((d) => ({ ...d, initiatives: list(d.initiatives).filter((_, j) => j !== i) }));
  const add = (item) => update((d) => ({ ...d, initiatives: [...list(d.initiatives), { id: `i${Date.now()}`, detail: "", impact: 5, confidence: 5, ease: 5, ...item }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_initiative") return false;
    const p = s.action.payload || {};
    const name = coachText(p.name);
    if (!name) return false;
    const [impact, confidence, ease] = [p.impact, p.confidence, p.ease].map((v) => coachNumber(v, 5));
    if ([impact, confidence, ease].includes(null)) return false;
    add({ name, impact: clamp(impact, 1, 10), confidence: clamp(confidence, 1, 10), ease: clamp(ease, 1, 10) });
    return true;
  }

  return (
    <FrameworkFrame tool="ice_scoring" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Do this first"
          value={top ? nameOf(top) : undefined}
          valueClassName="text-[24px]"
          sub={top ? `ICE score ${top.score.toLocaleString("en-US")} of 1,000. Average ${a.avgScore.toFixed(1)}.` : "Add an idea to score it."}
        />

        <section className={`${card} p-4`} aria-labelledby="ice-ideas">
          <h2 id="ice-ideas" className="text-[15px] font-bold text-ink">Your ideas</h2>
          <p className="mb-3 text-[13px] text-ink-3">Score each from 1 (low) to 10 (high). The ICE score is the three multiplied together.</p>
          {a.scored.length === 0 ? (
            <EmptyHint example="Offer an annual plan">Add your first idea below.</EmptyHint>
          ) : (
            <ul aria-label="Initiatives" className="flex flex-col gap-2">
              {a.scored.map((item, i) => (
                <li key={i} className="grid grid-cols-[minmax(0,1fr)_32px] items-start gap-2 rounded-[12px] border border-line p-3 md:grid-cols-[minmax(0,1fr)_auto_64px_32px] md:items-center md:gap-4">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <LineField label={`Initiative ${i + 1}`} value={String(item.name ?? "")} placeholder="Name the idea" onChange={(name) => setAt(i, { name })} className="w-full font-semibold" />
                    <LineField label={`Detail, initiative ${i + 1}`} value={String(item.detail ?? "")} placeholder="Why it matters" onChange={(detail) => setAt(i, { detail })} className="w-full text-ink-2" />
                  </div>
                  <div className="col-span-2 row-start-2 grid grid-cols-3 gap-2 md:col-span-1 md:col-start-2 md:row-start-1">
                    {SCORES.map((s) => (
                      <div key={s.key} className="md:w-[84px]">
                        <p aria-hidden="true" className="mb-1 text-xs text-ink-3">{s.label}</p>
                        <NumberField label={`${s.label}, initiative ${i + 1}`} min="1" max="10" value={item[s.key]} onChange={(v) => setAt(i, { [s.key]: clamp(v, 1, 10) })} />
                      </div>
                    ))}
                  </div>
                  <p className="col-span-2 row-start-3 text-sm text-ink-2 md:col-span-1 md:col-start-3 md:row-start-1 md:text-right">
                    <span className="text-xs text-ink-3 md:block">Score </span>
                    <span className="mono text-lg font-bold text-ink">{item.score.toLocaleString("en-US")}</span>
                  </p>
                  <RemoveButton label={`Remove initiative ${i + 1}`} onClick={() => removeAt(i)} className="col-start-2 row-start-1 md:col-start-4" />
                </li>
              ))}
            </ul>
          )}
          <AddInitiative onAdd={(name) => add({ name })} />
        </section>

        {a.sorted.length > 0 && (
          <section className={`${card} p-4`} aria-labelledby="ice-ranked">
            <h2 id="ice-ranked" className="mb-3 text-[15px] font-bold text-ink">Ranked</h2>
            <ol aria-label="Ranked ideas" className="flex flex-col gap-3">
              {a.sorted.map((item) => (
                <li key={item.index}>
                  <div className="mb-1 flex justify-between gap-3 text-sm">
                    <span className="min-w-0 break-words text-ink">{nameOf(item)}</span>
                    <span className="mono font-semibold text-ink">{item.score.toLocaleString("en-US")}</span>
                  </div>
                  <Bar value={item.score} max={a.maxScore} />
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </FrameworkFrame>
  );
}
