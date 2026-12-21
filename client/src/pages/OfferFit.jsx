import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { btn, btnSm, card, field } from "../components/ui";
import { AnswerCard, EmptyHint, LineField, RatingField, RemoveButton, SelectField, Stat, StringList } from "../components/blocks";
import { coachNumber, coachText } from "../lib/coach";
import { clamp } from "../lib/num";
import { has, joinFilled, notes } from "../lib/text";
import { analyzeOfferFit, PROOF_OPTIONS, rating, withDefaults } from "./offerFit/model";

const COACH_ACTIONS = [
  { type: "add_need", label: "Add this need", payload: '{"need": "what the customer needs, in their words", "matters": 1-5, "today": "what they do about it now"}' },
  { type: "add_answer", label: "Add this answer", payload: '{"need": "the exact text of a need already on the list", "answer": "what the offer does about it"}' },
];

const list = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === "string" || typeof v === "number" ? String(v) : "");
const same = (a, b) => str(a).trim().toLowerCase() === str(b).trim().toLowerCase();
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const addSentence = (before, next) => joinFilled([before, next], /[.!?]$/.test(before) ? " " : ". ");
const smallValue = "mt-1 break-words text-[15px] font-semibold leading-snug text-ink";

function AddNeed({ onAdd }) {
  const [need, setNeed] = useState("");
  return (
    <form
      aria-label="Add a need"
      onSubmit={(e) => {
        e.preventDefault();
        if (!need.trim()) return;
        onAdd({ need: need.trim() });
        setNeed("");
      }}
      className="mt-4 flex gap-2"
    >
      <input aria-label="New need" placeholder="e.g. Know which orders are late" value={need} onChange={(e) => setNeed(e.target.value)} className={`${field} flex-1`} />
      <button type="submit" className={`${btn} ${btnSm}`}>
        <Icon name="add" className="text-[16px]" /> Add need
      </button>
    </form>
  );
}

function Labelled({ label, children }) {
  return (
    <div className="min-w-0">
      <p aria-hidden="true" className="mb-1 text-xs text-ink-3">{label}</p>
      {children}
    </div>
  );
}

export default function OfferFit() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="offer_fit" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeOfferFit(data);
  const needs = list(data.needs);
  const unrated = a.needs.length - a.rated;

  const setAt = (i, patch) => update((d) => ({ ...d, needs: list(d.needs).map((n, j) => (j === i ? { ...n, ...patch } : n)) }));
  const removeAt = (i) => update((d) => ({ ...d, needs: list(d.needs).filter((_, j) => j !== i) }));
  const add = (need) =>
    update((d) => ({ ...d, needs: [...list(d.needs), { id: `n${Date.now()}`, need: "", matters: "", today: "", answer: "", proof: "none", ...need }] }));

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    const need = coachText(p.need);
    if (!need) return false;
    if (s.action?.type === "add_need") {
      const matters = coachNumber(p.matters, "");
      if (matters === null) return false;
      add({ need, matters: matters === "" ? "" : clamp(matters, 1, 5), today: coachText(p.today) });
      return true;
    }
    if (s.action?.type === "add_answer") {
      const answer = coachText(p.answer);
      const i = needs.findIndex((n) => same(n?.need, need));
      if (!answer || i < 0) return false;
      update((d) => ({ ...d, needs: list(d.needs).map((n, j) => (j === i ? { ...n, answer: addSentence(str(n?.answer).trim(), answer) } : n)) }));
      return true;
    }
    return false;
  }

  return (
    <FrameworkFrame tool="offer_fit" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_1.2fr_1fr]">
          <AnswerCard
            label={a.usesTop ? "Needs that matter most, answered" : "Needs answered"}
            value={a.total ? `${a.answered} of ${a.total}` : "—"}
            sub={
              !a.total
                ? "Add a need to see how well your offer fits."
                : unrated > 0
                  ? `${count(unrated, "need isn't", "needs aren't")} rated yet.`
                  : a.usesTop
                    ? "The needs you rated 4 or 5."
                    : "None are rated 4 or 5, so this counts them all."
            }
            className="sm:col-span-2 xl:col-span-1"
          />
          <Stat
            label="Biggest need you don't answer"
            value={a.gap ? a.gap.need : a.unanswered ? "Rate your needs to find it." : a.total ? "None. You answer them all." : "—"}
            valueClassName={smallValue}
            sub={a.gap ? `Matters ${a.gap.matters} of 5` : undefined}
          />
          <Stat label="Answers with proof" value={a.answers ? `${a.proven} of ${a.answers}` : "—"} sub="They tried it or paid for it. Being told doesn't count." />
        </div>

        <section className={`${card} p-4`} aria-labelledby="of-who">
          <h2 id="of-who" className="mb-2 text-[15px] font-bold text-ink">Who this is for</h2>
          <LineField label="Who this is for" value={str(data.customer)} placeholder="One group of people, e.g. first-time landlords with one flat" onChange={(customer) => update((d) => ({ ...d, customer }))} className="w-full" />
        </section>

        <section className={`${card} p-4`} aria-labelledby="of-needs">
          <h2 id="of-needs" className="text-[15px] font-bold text-ink">What they need</h2>
          <p className="mb-3 text-[13px] text-ink-3">Use their words. Rate how much each one matters to them, from 1 (nice to have) to 5 (can't do without).</p>
          {needs.length === 0 ? (
            <EmptyHint example="Know which orders are late before the customer calls">Add the first thing your customer needs.</EmptyHint>
          ) : (
            <ul aria-label="Needs" className="flex flex-col gap-3">
              {needs.map((n, i) => {
                const answered = has(n?.answer);
                return (
                  <li key={i} className="rounded-[12px] border border-line p-3">
                    <div className="flex items-start gap-2">
                      <LineField label={`Need ${i + 1}`} value={str(n?.need)} placeholder="What they need" onChange={(need) => setAt(i, { need })} className="w-0 flex-1 font-semibold" />
                      <RemoveButton label={`Remove need ${i + 1}`} onClick={() => removeAt(i)} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <span aria-hidden="true" className="text-xs text-ink-3">Matters</span>
                      <RatingField label={`Matters, need ${i + 1}`} value={rating(n?.matters) ?? n?.matters} onChange={(matters) => setAt(i, { matters })} />
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${answered ? "bg-success-tint text-success-ink" : "bg-warn-tint text-warn"}`}>
                        {answered ? "Answered" : "Not answered"}
                      </span>
                    </div>
                    <div className="mt-2.5 grid gap-2.5 md:grid-cols-2 xl:grid-cols-[1fr_1fr_170px]">
                      <Labelled label="What they do today">
                        <LineField label={`What they do today, need ${i + 1}`} value={str(n?.today)} placeholder="Nothing, a spreadsheet, a rival" onChange={(today) => setAt(i, { today })} className="w-full" />
                      </Labelled>
                      <Labelled label="What your offer does about it">
                        <LineField label={`What your offer does about it, need ${i + 1}`} value={str(n?.answer)} placeholder="Leave blank if nothing yet" onChange={(answer) => setAt(i, { answer })} className="w-full" />
                      </Labelled>
                      <Labelled label="Proof it works for them">
                        <SelectField label={`Proof it works for them, need ${i + 1}`} value={str(n?.proof) || "none"} options={PROOF_OPTIONS} onChange={(proof) => setAt(i, { proof })} />
                      </Labelled>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <AddNeed onAdd={add} />
        </section>

        <section className={`${card} p-4`} aria-labelledby="of-extras">
          <h2 id="of-extras" className="text-[15px] font-bold text-ink">Parts of your offer that answer nothing above</h2>
          <p className="mb-3 text-[13px] text-ink-3">Each one costs time and money. Find the need it serves, or think about dropping it.</p>
          <StringList label="Extra" items={notes(data.extras)} onChange={(extras) => update((d) => ({ ...d, extras }))} placeholder="e.g. A mobile app nobody opens" />
          {a.extras.length > 0 && <p className="mt-3 text-sm text-ink-2">{`${count(a.extras.length, "part")} of your offer that nobody asked for.`}</p>}
        </section>
      </div>
    </FrameworkFrame>
  );
}
