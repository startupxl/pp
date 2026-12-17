import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import Icon from "../components/Icon";
import Glyph from "../catalog/Glyph";
import { api } from "../api";
import { usePlan } from "../hooks/usePlan";
import { startFrameworkSession } from "../startTool";
import { GOALS, metaFor, whenToUse } from "../catalog/frameworkMeta";
import { suggestFrameworks } from "../catalog/suggest";
import { loadAllWork, frameworkName } from "../catalog/work";
import { routeFor } from "../catalog/routes";
import { timeAgo } from "../catalog/time";
import { btnPrimary, chip, card, page } from "../components/ui";

const EXAMPLES = ["Our sign-ups dropped", "How long will our cash last?", "Pitch a new idea to my boss"];

function SuggestionCard({ framework, why, best, onStart, busy }) {
  const meta = metaFor(framework);
  return (
    <li className={`${card} grid grid-cols-[44px_1fr] gap-3 p-3.5 ${best ? "border-accent shadow-[var(--shadow-card)]" : ""}`}>
      <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-accent-tint">
        <Glyph kind={meta.glyph} />
      </span>
      <div className="min-w-0">
        <h3 className="font-semibold text-ink">{framework.name}</h3>
        <p className="mt-0.5 text-[13px] text-ink-2">{why}</p>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span className="mono text-xs text-ink-3">
            {best ? "Best fit" : "Also fits"}
            {meta.minutes ? `, ${meta.minutes} min` : ""}
          </span>
          <button
            type="button"
            onClick={onStart}
            disabled={busy}
            aria-label={`Start ${framework.name}`}
            className="text-[13px] font-semibold text-accent hover:text-accent-hover disabled:opacity-50"
          >
            Start
          </button>
        </div>
      </div>
    </li>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { aiIncluded } = usePlan();
  const [frameworks, setFrameworks] = useState([]);
  const [work, setWork] = useState(null);
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState(null); // [{ framework, why }]
  const [thinking, setThinking] = useState(false);
  const [starting, setStarting] = useState(null);

  useEffect(() => {
    api.getFrameworks().then((r) => setFrameworks(r?.frameworks || [])).catch(() => setFrameworks([]));
    loadAllWork().then(setWork);
  }, []);

  const byTool = useMemo(() => new Map(frameworks.map((f) => [f.tool, f])), [frameworks]);

  function keywordSuggestions(query) {
    return suggestFrameworks(query, frameworks).map((f) => ({ framework: f, why: whenToUse(f) }));
  }

  async function suggest(query = text) {
    const q = query.trim();
    if (!q) return;
    setThinking(true);
    let picks = [];
    if (aiIncluded) {
      try {
        const res = await api.aiRecommend({ situation: q });
        picks = (res?.recommendations || [])
          .map((r) => ({ framework: byTool.get(r.tool), why: r.why }))
          .filter((p) => p.framework);
      } catch {
        picks = []; // over the limit or AI down: keyword matching still answers
      }
    }
    if (!picks.length) picks = keywordSuggestions(q);
    setSuggestions(picks);
    setThinking(false);
  }

  async function start(framework) {
    setStarting(framework.tool);
    try {
      await startFrameworkSession(navigate, framework);
    } finally {
      setStarting(null);
    }
  }

  const goalExamples = (key) =>
    [...new Map(frameworks.filter((f) => metaFor(f).goal === key).map((f) => [f.tool, f])).values()]
      .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
      .slice(0, 3)
      .map((f) => f.name.replace(/ (Workshop|Workspace|Builder|Lab)$/, ""))
      .join(", ");

  return (
    <Layout>
      <div className={page}>
        <section className={`${card} relative overflow-hidden px-5 pb-6 pt-7 md:px-7`} aria-labelledby="ask-heading">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-32 h-80 w-[520px] opacity-55"
            style={{ background: "radial-gradient(closest-side, var(--color-glow-1), transparent), radial-gradient(closest-side at 70% 60%, var(--color-glow-2), transparent)" }}
          />
          <h1 id="ask-heading" className="relative text-[26px] font-extrabold tracking-[-0.03em] text-ink md:text-[32px]">
            What are you working on?
          </h1>
          <p className="relative mt-1 text-ink-2">
            Describe the decision or problem in a sentence. We'll suggest the frameworks that fit.
          </p>
          <form
            className="relative mt-4 flex flex-col gap-2.5 rounded-[14px] border-[1.5px] border-accent bg-bg p-2.5 shadow-[0_0_0_4px_var(--color-accent-tint)] sm:flex-row sm:items-center sm:pl-4"
            onSubmit={(e) => {
              e.preventDefault();
              suggest();
            }}
          >
            <Icon name="edit_note" className="hidden text-accent sm:inline-block" />
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Describe your problem"
              placeholder="We need to decide whether to raise prices for existing customers"
              className="min-w-0 flex-1 border-0 bg-transparent px-2 py-1.5 text-base text-ink outline-none placeholder:text-ink-3 sm:px-0"
            />
            <button type="submit" className={btnPrimary} disabled={!text.trim() || thinking}>
              {thinking ? "Thinking…" : "Suggest frameworks"}
            </button>
          </form>
          <div className="relative mt-3 flex flex-wrap items-center gap-2 text-[13px] text-ink-3">
            Try:
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                className={chip}
                onClick={() => {
                  setText(ex);
                  suggest(ex);
                }}
              >
                {ex}
              </button>
            ))}
          </div>

          {suggestions && (
            <div className="relative mt-5" aria-live="polite">
              {suggestions.length ? (
                <ul aria-label="Suggested frameworks" className="grid gap-3 md:grid-cols-3">
                  {suggestions.map((s, i) => (
                    <SuggestionCard
                      key={s.framework.tool}
                      framework={s.framework}
                      why={s.why}
                      best={i === 0}
                      busy={starting !== null}
                      onStart={() => start(s.framework)}
                    />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-2">
                  Nothing matched those words. Try describing the outcome you want, or{" "}
                  <Link to="/library" className="font-semibold text-accent">browse the library</Link>.
                </p>
              )}
            </div>
          )}
        </section>

        <section className="mt-8" aria-labelledby="continue-heading">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="continue-heading" className="text-lg font-bold tracking-[-0.01em]">Pick up where you left off</h2>
            <Link to="/work" className="text-[13px] font-semibold text-accent">All my work</Link>
          </div>
          {work && work.length === 0 && (
            <p className={`${card} p-4 text-sm text-ink-2`}>Nothing saved yet. Your work shows up here as soon as you start a framework.</p>
          )}
          {work && work.length > 0 && (
            <div className="grid gap-3 md:grid-cols-3">
              {work.slice(0, 3).map((item) => (
                <article key={`${item.kind}-${item.id}`} className={`${card} relative p-4 hover:border-line-2`}>
                  <p className="text-xs text-ink-3">{frameworkName(item)}</p>
                  <h3 className="mb-3 mt-1.5 text-[15px] font-semibold leading-snug text-ink">
                    <Link to={routeFor(item)} className="after:absolute after:inset-0">{item.title || "Untitled"}</Link>
                  </h3>
                  <p className="mono text-xs text-ink-3">{timeAgo(item.updatedAt)}</p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-8" aria-labelledby="goals-heading">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="goals-heading" className="text-lg font-bold tracking-[-0.01em]">Browse by goal</h2>
            <Link to="/library" className="text-[13px] font-semibold text-accent">Open the library</Link>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {GOALS.map((g) => (
              <Link
                key={g.key}
                to={`/library?goal=${g.key}`}
                className={`${card} flex min-w-0 items-center gap-3 p-3.5 hover:border-line-2`}
              >
                <Icon name={g.icon} className="rounded-lg bg-accent-tint p-2 text-[20px] text-accent" />
                <span className="min-w-0">
                  <b className="block text-sm text-ink">{g.label}</b>
                  <small className="block truncate text-xs text-ink-3">{goalExamples(g.key)}</small>
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
}
