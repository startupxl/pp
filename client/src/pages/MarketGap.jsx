import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { btn, btnSm, card, field } from "../components/ui";
import { AnswerCard, EmptyHint, LineField, NumberField, RemoveButton, SelectField, Stat } from "../components/blocks";
import { coachNumber, coachText } from "../lib/coach";
import { clamp } from "../lib/num";
import { analyzeMarketGap, MAX_RIVALS, MOVES, moveFor, movesFor, planFor, removeRival, withDefaults } from "./marketGap/model";
import ProfileChart from "./marketGap/ProfileChart";

const COACH_ACTIONS = [
  { type: "add_factor", label: "Add this factor", payload: '{"name": "something buyers choose on", "you": 0-10 for how you do today, or leave it out}' },
  { type: "suggest_move", label: "Use this move", payload: '{"factor": "the exact name of a factor already on the list", "move": "drop" | "cut" | "keep" | "raise" | "add"}' },
];

const WARNINGS = {
  "only-adding": "You're adding without cutting. Drop or cut back something buyers won't miss, to pay for it.",
  "only-cutting": "You're only cutting. Give buyers a new reason to choose you.",
};

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
const same = (a, b) => str(a).trim().toLowerCase() === str(b).trim().toLowerCase();
const inRange = (v) => (v === "" ? "" : clamp(v, 0, 10));
/** One score per rival, blank where nobody scored it. */
const scoresFor = (f, n) => Array.from({ length: n }, (_, i) => list(f?.rivals)[i] ?? "");
const wordsValue = "mt-1 break-words text-[15px] font-semibold leading-snug text-ink";

function AddForm({ label, name, placeholder, button, onAdd }) {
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
      className="mt-3 flex gap-2"
    >
      <input aria-label={name} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} className={`${field} flex-1`} />
      <button type="submit" className={`${btn} ${btnSm}`}>
        <Icon name="add" className="text-[16px]" /> {button}
      </button>
    </form>
  );
}

function Labelled({ label, className = "", children }) {
  return (
    <div className={`flex min-w-0 flex-col justify-end ${className}`}>
      <p aria-hidden="true" className="mb-1 break-words text-xs text-ink-3">{label}</p>
      {children}
    </div>
  );
}

export default function MarketGap() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="market_gap" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeMarketGap(data);
  const factors = list(data.factors);
  // Rivals with no name, or the same name, go by their number so every field stays distinct.
  const rivalNames = a.rivals.map((r, i) => (r.trim() && a.rivals.filter((x) => same(x, r)).length === 1 ? r.trim() : `Rival ${i + 1}`));

  const setAt = (i, patch) => update((d) => ({ ...d, factors: list(d.factors).map((f, j) => (j === i ? { ...f, ...patch } : f)) }));
  const setRivalScore = (i, r, v) =>
    update((d) => ({
      ...d,
      factors: list(d.factors).map((f, j) => (j === i ? { ...f, rivals: scoresFor(f, list(d.rivals).length).map((s, k) => (k === r ? v : s)) } : f)),
    }));
  const addRival = (name) =>
    update((d) => {
      const n = list(d.rivals).length;
      return { ...d, rivals: [...list(d.rivals), name], factors: list(d.factors).map((f) => ({ ...f, rivals: [...scoresFor(f, n), ""] })) };
    });
  const addFactor = (factor) =>
    update((d) => ({ ...d, factors: [...list(d.factors), { id: `f${Date.now()}`, name: "", you: "", rivals: scoresFor(null, list(d.rivals).length), plan: "", ...factor }] }));

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type === "add_factor") {
      const name = coachText(p.name);
      const you = coachNumber(p.you, "");
      if (!name || you === null || factors.some((f) => same(f?.name, name))) return false;
      addFactor({ name, you: inRange(you) });
      return true;
    }
    if (s.action?.type === "suggest_move") {
      const name = coachText(p.factor);
      const i = name ? factors.findIndex((f) => same(f?.name, name)) : -1;
      if (i < 0 || !movesFor(factors[i].you).includes(p.move)) return false;
      // Already that move: keep the planned score the person chose.
      if (moveFor(factors[i].you, factors[i].plan) !== p.move) setAt(i, { plan: planFor(p.move, factors[i].you) });
      return true;
    }
    return false;
  }

  return (
    <FrameworkFrame tool="market_gap" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr]">
          <AnswerCard
            label="Factors where your plan stands apart"
            value={a.scored ? `${a.apartPlan} of ${a.scored}` : "—"}
            sub={
              a.scored
                ? `Today it's ${a.apartToday}. Apart means 3 points or more from every rival you've scored.${a.unscored ? ` ${a.unscored} not scored yet.` : ""}`
                : "Score yourself and a rival to see where you stand apart."
            }
            className="sm:col-span-2 xl:col-span-1"
          />
          <Stat label="Doing more of" value={a.more.join(", ") || "Nothing yet"} valueClassName={wordsValue} />
          <Stat label="Doing less of" value={a.less.join(", ") || "Nothing yet"} valueClassName={wordsValue} />
        </div>

        {a.warning && (
          <p className="flex items-start gap-2 rounded-[12px] bg-warn-tint p-3 text-sm text-warn">
            <Icon name="balance" className="mt-px text-[18px]" />
            <span>{WARNINGS[a.warning]}</span>
          </p>
        )}

        <section className={`${card} min-w-0 p-4`} aria-labelledby="mg-chart">
          <h2 id="mg-chart" className="mb-3 text-[15px] font-bold text-ink">You against your rivals</h2>
          {a.scored >= 2 ? <ProfileChart factors={a.factors} rivals={rivalNames} /> : <p className="text-sm text-ink-3">Score yourself and a rival on two or more factors to see the chart.</p>}
        </section>

        <section className={`${card} p-4`} aria-labelledby="mg-rivals">
          <h2 id="mg-rivals" className="text-[15px] font-bold text-ink">Who buyers compare you with</h2>
          <p className="mb-3 text-[13px] text-ink-3">Include what people do instead of buying, not only companies like yours.</p>
          {a.rivals.length === 0 ? (
            <EmptyHint example="Doing it in a spreadsheet">Add your first rival below.</EmptyHint>
          ) : (
            <ul aria-label="Rivals" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {a.rivals.map((r, i) => (
                <li key={i} className="flex items-start gap-1">
                  <LineField label={`Rival ${i + 1}`} value={r} placeholder="Name" onChange={(name) => update((d) => ({ ...d, rivals: list(d.rivals).map((x, j) => (j === i ? name : x)) }))} className="w-0 flex-1" />
                  <RemoveButton label={`Remove rival ${i + 1}`} onClick={() => update((d) => removeRival(d, i))} />
                </li>
              ))}
            </ul>
          )}
          {a.rivals.length < MAX_RIVALS ? (
            <AddForm label="Add a rival" name="New rival" placeholder="e.g. The market leader" button="Add rival" onAdd={addRival} />
          ) : (
            <p className="mt-3 text-[13px] text-ink-3">You can compare up to three rivals.</p>
          )}
        </section>

        <section className={`${card} p-4`} aria-labelledby="mg-factors">
          <h2 id="mg-factors" className="text-[15px] font-bold text-ink">What buyers choose on</h2>
          <p className="mb-3 text-[13px] text-ink-3">Score as a buyer would. 0 means it isn't offered. 10 is the best a buyer could get. Then decide what to change.</p>
          {factors.length === 0 ? (
            <EmptyHint example="Delivery before 8 am">Add the first thing buyers choose on.</EmptyHint>
          ) : (
            <ol aria-label="Factors" className="flex flex-col gap-3">
              {factors.map((f, i) => {
                const { move } = a.factors[i];
                return (
                  <li key={i} className="rounded-[12px] border border-line p-3">
                    <div className="flex items-start gap-2">
                      <span className="mono mt-1 grid h-7 w-7 flex-none place-items-center rounded-full border border-line-2 bg-bg-soft text-xs text-ink-2">{i + 1}</span>
                      <LineField label={`Factor ${i + 1}`} value={str(f?.name)} placeholder="What buyers choose on" onChange={(name) => setAt(i, { name })} className="w-0 flex-1 font-semibold" />
                      <RemoveButton label={`Remove factor ${i + 1}`} onClick={() => update((d) => ({ ...d, factors: list(d.factors).filter((_, j) => j !== i) }))} />
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <Labelled label="You today">
                        <NumberField label={`You today, factor ${i + 1}`} min="0" max="10" allowBlank value={f?.you} onChange={(v) => setAt(i, { you: inRange(v) })} />
                      </Labelled>
                      {rivalNames.map((name, r) => (
                        <Labelled key={r} label={name}>
                          <NumberField label={`${name}, factor ${i + 1}`} min="0" max="10" allowBlank value={list(f?.rivals)[r]} onChange={(v) => setRivalScore(i, r, inRange(v))} />
                        </Labelled>
                      ))}
                    </div>
                    <div className="mt-2.5 border-t border-line pt-2.5">
                      {move === null ? (
                        <p className="text-[13px] text-ink-3">Score yourself to pick a move.</p>
                      ) : (
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                          <Labelled label="Your move">
                            <SelectField label={`Your move, factor ${i + 1}`} value={move} options={movesFor(f.you).map((value) => ({ value, label: MOVES[value] }))} onChange={(m) => setAt(i, { plan: planFor(m, f.you) })} />
                          </Labelled>
                          <Labelled label="Planned score">
                            <NumberField label={`Planned score, factor ${i + 1}`} min="0" max="10" allowBlank value={f.plan} placeholder={String(a.factors[i].you)} onChange={(v) => setAt(i, { plan: inRange(v) })} />
                          </Labelled>
                          {a.factors[i].apartPlan && (
                            <p className="col-span-2 self-end sm:pb-1.5">
                              <span className="rounded-full bg-success-tint px-2.5 py-1 text-xs font-semibold text-success-ink">Stands apart</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <AddForm label="Add a factor" name="New factor" placeholder="e.g. Speed of delivery" button="Add factor" onAdd={(name) => addFactor({ name })} />
        </section>
      </div>
    </FrameworkFrame>
  );
}
