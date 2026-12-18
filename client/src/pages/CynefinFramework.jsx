import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { useFocusLater } from "../hooks/useFocusLater";
import { AnswerCard, EmptyHint } from "../components/blocks";
import { btn, btnSm, card } from "../components/ui";
import { DOMAINS, SAMPLE_SITUATIONS, analyzeCynefin, groupByDomain } from "./cynefin/model";

const COACH_ACTIONS = [
  { type: "add_situation", label: "Add this situation", payload: `{"text": "the situation", "domain": one of ${JSON.stringify(Object.keys(DOMAINS))}}` },
];
// The recognised Cynefin layout: Complex | Complicated over Chaotic | Clear.
const GRID = ["complex", "complicated", "chaotic", "clear"];
const TONE = {
  success: "bg-success-tint text-success-ink",
  accent: "bg-accent-tint text-accent",
  warn: "bg-warn-tint text-ink",
  flag: "bg-flag-tint text-flag",
};
const field = "min-w-0 rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const defaults = (stored) => ({ ...stored, situations: Array.isArray(stored?.situations) ? stored.situations : structuredClone(SAMPLE_SITUATIONS) });
const nameOf = (s, index) => String(s?.text ?? "").trim() || `situation ${index + 1}`;

function SituationRow({ s, index, onText, onDomain, onRemove }) {
  const name = nameOf(s, index);
  return (
    <li className="flex items-start gap-2">
      <textarea
        rows={1}
        aria-label={`Situation ${index + 1}`}
        value={s?.text ?? ""}
        onChange={(e) => onText(e.target.value.replace(/\n/g, " "))}
        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())}
        className={`${field} w-0 flex-1 resize-none [field-sizing:content]`}
      />
      <select aria-label={`Domain, ${name}`} value={DOMAINS[s?.domain] ? s.domain : ""} onChange={(e) => onDomain(e.target.value)} className={`${field} w-[8.5rem] shrink-0 py-1.5`}>
        {!DOMAINS[s?.domain] && <option value="">Not sorted</option>}
        {Object.entries(DOMAINS).map(([k, d]) => (
          <option key={k} value={k}>{d.label}</option>
        ))}
      </select>
      <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
        <Icon name="close" className="text-[18px]" />
      </button>
    </li>
  );
}

function AddSituation({ onAdd }) {
  const [text, setText] = useState("");
  const [domain, setDomain] = useState("complicated");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onAdd(text.trim(), domain);
        setText("");
      }}
      className="flex flex-col gap-2 sm:flex-row"
    >
      <input aria-label="New situation" placeholder="Describe a situation or decision" value={text} onChange={(e) => setText(e.target.value)} className={`${field} sm:flex-1`} />
      <select aria-label="Domain for the new situation" value={domain} onChange={(e) => setDomain(e.target.value)} className={field}>
        {Object.entries(DOMAINS).map(([k, d]) => (
          <option key={k} value={k}>{d.label}</option>
        ))}
      </select>
      <button type="submit" aria-label="Add situation" className={`${btn} ${btnSm}`}>
        <Icon name="add" className="text-[16px]" /> Add
      </button>
    </form>
  );
}

export default function CynefinFramework() {
  const { id } = useParams();
  const { loading, notFound, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });
  const focusLater = useFocusLater();

  if (loading || notFound || !data) return <FramePlaceholder tool="cynefin_framework" loading={loading} />;

  const situations = data.situations;
  const a = analyzeCynefin(data);
  const groups = groupByDomain(situations);
  const setAt = (i, patch) => update((d) => ({ ...d, situations: d.situations.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const removeAt = (i) => update((d) => ({ ...d, situations: d.situations.filter((_, j) => j !== i) }));
  const add = (text, domain) => update((d) => ({ ...d, situations: [...d.situations, { id: `s${Date.now()}`, text, domain }] }));
  const row = ({ s, index }) => (
    <SituationRow
      key={s?.id ?? index}
      s={s}
      index={index}
      onText={(text) => setAt(index, { text })}
      onDomain={(domain) => {
        focusLater(`Domain, ${nameOf(s, index)}`);
        setAt(index, { domain });
      }}
      onRemove={() => removeAt(index)}
    />
  );

  function applySuggestion(s) {
    const text = String(s.action?.payload?.text || "").trim();
    const domain = s.action?.payload?.domain;
    if (s.action?.type !== "add_situation" || !text || !DOMAINS[domain]) return false;
    add(text, domain);
    return true;
  }

  const counts = Object.entries(a.counts).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${DOMAINS[k].label.toLowerCase()}`).join(", ");

  return (
    <FrameworkFrame
      tool="cynefin_framework"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Your default mode"
          value={a.dominant ? DOMAINS[a.dominant].label : undefined}
          valueClassName="text-2xl md:text-[28px]"
          sub={a.dominant ? `${DOMAINS[a.dominant].response}. ${situations.length} situation${situations.length === 1 ? "" : "s"}: ${counts}.` : "Add a situation to see which mode fits."}
        />

        <div className="grid gap-3 md:grid-cols-2">
          {GRID.map((k) => {
            const d = DOMAINS[k];
            return (
              <section key={k} aria-label={d.label} className={`${card} flex flex-col gap-2 p-4`}>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[15px] font-bold text-ink">{d.label}</h2>
                  <span className={`rounded-md px-1.5 py-0.5 text-[12px] font-semibold ${TONE[d.tone]}`}>{d.response}</span>
                  <span className="mono ml-auto text-[12px] text-ink-3">{a.counts[k]}</span>
                </div>
                <p className="text-[13px] text-ink-3">{d.desc}</p>
                {groups[k].length ? <ul className="flex flex-col gap-2">{groups[k].map(row)}</ul> : <EmptyHint>Nothing here yet.</EmptyHint>}
              </section>
            );
          })}
        </div>

        {groups.other.length > 0 && (
          <section aria-label="Not sorted yet" className={`${card} flex flex-col gap-2 p-4`}>
            <h2 className="text-[15px] font-bold text-ink">Not sorted yet</h2>
            <p className="text-[13px] text-ink-3">Pick a domain for each of these.</p>
            <ul className="flex flex-col gap-2">{groups.other.map(row)}</ul>
          </section>
        )}

        <section className={`${card} p-4`}>
          <h2 className="mb-2 text-[15px] font-bold text-ink">Add a situation</h2>
          <AddSituation onAdd={add} />
        </section>
      </div>
    </FrameworkFrame>
  );
}
