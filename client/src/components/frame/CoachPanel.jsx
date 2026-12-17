import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../Icon";
import AIUpgradeNote, { aiLimitKind } from "../AIUpgradeNote";
import { api } from "../../api";
import { getFrameworkGuide } from "../../frameworkGuides";
import { GOOD_LOOKS_LIKE } from "../../catalog/goodLooksLike";
import { btn, btnGhost, btnPrimary, btnSm } from "../ui";

const COACH_ERROR = "The coach couldn't answer just now. Try again in a moment.";

function GuideTab({ tool }) {
  const guide = getFrameworkGuide(tool);
  const good = GOOD_LOOKS_LIKE[tool];
  const block = (label, body) =>
    body ? (
      <div>
        <h3 className="text-[13px] font-semibold text-ink">{label}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-ink-2">{body}</p>
      </div>
    ) : null;
  return (
    <div className="flex flex-col gap-4">
      {block("What it is", guide?.whatItIs)}
      {block("When to use it", guide?.whenToUse)}
      {block("How to fill it in", guide?.howTo)}
      {good && (
        <div>
          <h3 className="text-[13px] font-semibold text-ink">What good looks like</h3>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {good.map((line) => (
              <li key={line} className="flex gap-2 text-[13px] text-ink-2">
                <Icon name="check_circle" className="mt-px text-[17px] text-success" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function FreeCoach() {
  return (
    <div className="rounded-[10px] border border-line bg-bg-soft p-3 text-[13px] text-ink-2">
      <p>
        The AI coach comes with Pro. It reads your work, points out gaps and can fill in suggestions for you.{" "}
        <Link to="/billing" className="font-semibold text-accent hover:text-accent-hover">See plans</Link>
      </p>
      <p className="mt-2">The guide stays free on every plan.</p>
    </div>
  );
}

function Suggestion({ s, actionLabel, failed, onApply, onDismiss }) {
  return (
    <article className="rounded-[10px] border border-glow-1 bg-gradient-to-b from-[#f5f7ff] to-bg p-3 text-[13px] text-ink-2">
      <h4 className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink">
        <Icon name="auto_awesome" className="text-[17px] text-accent" />
        {s.title}
      </h4>
      <p>{s.body}</p>
      {failed && <p className="mt-1.5 text-[12px] text-flag">This one couldn't be added automatically. Add it yourself, or check again.</p>}
      <div className="mt-2.5 flex gap-1.5">
        {actionLabel && (
          <button type="button" className={`${btnPrimary} ${btnSm}`} onClick={onApply}>{actionLabel}</button>
        )}
        <button type="button" className={`${btnGhost} ${btnSm}`} onClick={onDismiss}>Dismiss</button>
      </div>
    </article>
  );
}

function ProCoach({ tool, title, data, coachActions = [], onApplySuggestion, pitchPending, onPitchStarted }) {
  const [busy, setBusy] = useState(null); // "check" | "ask" | "pitch"
  const [review, setReview] = useState(null); // { reply, suggestions }
  const [chat, setChat] = useState([]); // [{ role, content }]
  const [question, setQuestion] = useState("");
  const [pitch, setPitch] = useState("");
  const [copied, setCopied] = useState(false);
  const [limit, setLimit] = useState(null);
  const [error, setError] = useState("");
  const allowed = new Map(coachActions.map((a) => [a.type, a.label]));
  const [failedIds, setFailedIds] = useState([]);

  async function run(kind, fn) {
    if (busy) return;
    setBusy(kind);
    setError("");
    try {
      await fn();
    } catch (err) {
      if (aiLimitKind(err)) setLimit(aiLimitKind(err));
      else setError(COACH_ERROR);
    } finally {
      setBusy(null);
    }
  }

  const check = () =>
    run("check", async () => {
      const res = await api.aiCoach({ tool, mode: "check", data, title, allowedActions: coachActions.map((a) => (a.payload ? { type: a.type, payload: a.payload } : a.type)) });
      setFailedIds([]);
      setReview({ reply: res.reply ?? res.text ?? "", suggestions: res.suggestions || [] });
    });

  const ask = (e) => {
    e.preventDefault();
    const message = question.trim();
    if (!message) return;
    run("ask", async () => {
      const res = await api.aiCoach({ tool, message, history: chat, data, title });
      setChat((c) => [...c, { role: "user", content: message }, { role: "assistant", content: res.reply ?? res.text ?? "" }]);
      setQuestion("");
    });
  };

  const makePitch = () =>
    run("pitch", async () => {
      const res = await api.aiNarrative({ tool, documentData: data || {}, title });
      setPitch(res.text || "");
      setCopied(false);
    });

  // "Turn into a pitch" chosen from the Export menu.
  useEffect(() => {
    if (!pitchPending) return;
    onPitchStarted?.();
    makePitch();
  });

  const drop = (id) => setReview((r) => ({ ...r, suggestions: r.suggestions.filter((s) => s.id !== id) }));

  return (
    <div className="flex flex-1 flex-col gap-3.5">
      {limit && (
        <p className="rounded-[10px] bg-warn-tint p-3 text-[13px] text-warn">
          <AIUpgradeNote kind={limit} />
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnPrimary} ${btnSm}`} onClick={check} disabled={Boolean(busy)}>
          <Icon name="fact_check" className="text-[18px]" />
          {busy === "check" ? "Checking…" : "Check my work"}
        </button>
        <button type="button" className={`${btn} ${btnSm}`} onClick={makePitch} disabled={Boolean(busy)}>
          <Icon name="campaign" className="text-[18px]" />
          {busy === "pitch" ? "Writing…" : "Turn into a pitch"}
        </button>
      </div>

      {error && <p role="alert" className="text-[13px] text-flag">{error}</p>}

      <div aria-live="polite" className="flex flex-col gap-3">
        {review?.reply && <p className="text-[13px] text-ink">{review.reply}</p>}
        {review?.suggestions.map((s) => (
          <Suggestion
            key={s.id}
            s={s}
            actionLabel={s.action && allowed.get(s.action.type)}
            failed={failedIds.includes(s.id)}
            onApply={() => {
              // Pages return false when the suggestion doesn't fit; keep it on screen then.
              if (onApplySuggestion?.(s) === false) setFailedIds((f) => (f.includes(s.id) ? f : [...f, s.id]));
              else drop(s.id);
            }}
            onDismiss={() => drop(s.id)}
          />
        ))}
        {pitch && (
          <div className="rounded-[10px] border border-line p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-ink">Your pitch</h3>
              <button
                type="button"
                className={`${btnGhost} ${btnSm}`}
                onClick={() => navigator.clipboard?.writeText(pitch).then(() => setCopied(true))}
              >
                <Icon name="content_copy" className="text-[16px]" />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink-2">{pitch}</p>
          </div>
        )}
        {chat.map((m, i) => (
          <p
            key={i}
            className={`rounded-[10px] px-3 py-2 text-[13px] ${m.role === "user" ? "self-end bg-accent-tint text-ink" : "bg-bg-soft text-ink-2"}`}
          >
            {m.content}
          </p>
        ))}
      </div>

      <form onSubmit={ask} className="mt-auto flex items-center gap-2 rounded-[10px] border border-line-2 py-1.5 pl-3 pr-1.5 focus-within:border-accent">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          aria-label="Ask the coach"
          placeholder="Ask the coach about this…"
          className="min-w-0 flex-1 border-0 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
        />
        <button type="submit" aria-label="Send" disabled={!question.trim() || Boolean(busy)} className="grid h-8 w-8 place-items-center rounded-lg text-accent hover:bg-accent-tint disabled:opacity-40">
          <Icon name="send" className="text-[18px]" />
        </button>
      </form>
    </div>
  );
}

/** Right-hand panel: Guide for everyone, Coach for Pro and Team. */
export default function CoachPanel({ tab, onTab, aiIncluded, onHide, ...coachProps }) {
  const tabs = [
    { key: "guide", label: "Guide" },
    { key: "coach", label: "Coach" },
  ];
  return (
    <aside
      aria-label="Guide and coach"
      data-print-hide
      className="flex flex-col gap-3.5 border-line bg-bg p-4 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:max-h-[75vh] max-lg:overflow-y-auto max-lg:rounded-t-[22px] max-lg:border-t max-lg:shadow-[var(--shadow-lift)] lg:sticky lg:top-[57px] lg:h-[calc(100vh-57px)] lg:overflow-y-auto lg:border-l"
    >
      <div className="flex items-center gap-2">
        <div role="tablist" aria-label="Guide and coach" className="flex flex-1 rounded-[10px] border border-line bg-bg-soft p-[3px]">
          {tabs.map((t) => (
            <button
              key={t.key}
              id={`tab-${t.key}`}
              role="tab"
              type="button"
              aria-selected={tab === t.key}
              aria-controls={`tabpanel-${t.key}`}
              onClick={() => onTab(t.key)}
              className={`flex-1 rounded-lg py-1.5 text-[13px] font-semibold ${tab === t.key ? "bg-bg text-ink shadow-[0_1px_2px_rgba(16,24,40,.08)]" : "text-ink-3 hover:text-ink"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={onHide} aria-label="Hide guide and coach" className="grid h-8 w-8 place-items-center rounded-lg text-ink-3 hover:bg-bg-soft hover:text-ink">
          <Icon name="right_panel_close" className="text-[20px] max-lg:hidden" />
          <Icon name="close" className="text-[20px] lg:hidden" />
        </button>
      </div>
      <div id={`tabpanel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="flex flex-1 flex-col">
        {tab === "guide" ? <GuideTab tool={coachProps.tool} /> : aiIncluded ? <ProCoach {...coachProps} /> : <FreeCoach />}
      </div>
    </aside>
  );
}
