import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { btn, btnPrimary, card } from "../components/ui";
import { api } from "../api";
import SwotGrid from "./swot/SwotGrid";

// Only the context is the user's working data; stage, committed and the analysis
// belong to the server, so autosave sends nothing but contextText.
const defaults = (stored) => ({ contextText: typeof stored.contextText === "string" ? stored.contextText : "" });

export function swotSteps(session, analysis) {
  return [
    { key: "context", label: "Context", done: Boolean(String(session?.contextText || "").trim()) },
    { key: "analysis", label: "Analysis", done: Boolean(analysis) },
    { key: "strategy", label: "Strategy", done: Boolean(session?.committed) },
  ];
}

export default function Workshop() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loading, notFound, error, reload, doc, data, title, saveState, update, rename, retry } = useFrameworkDoc({ source: "session", id, defaults });
  const [live, setLive] = useState(null); // session as the last generate/commit returned it
  const [result, setResult] = useState(undefined);
  const [busy, setBusy] = useState(null);
  const [failed, setFailed] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="swot" loading={loading} error={error} onRetry={reload} />;

  const session = { ...doc, ...live, contextText: data.contextText };
  const analysis = result !== undefined ? result : doc?.analysis || null;
  const stage = session.stage || "context";
  const context = data.contextText;

  async function generate() {
    setBusy("generate");
    setFailed("");
    try {
      const res = await api.generateAnalysis(id, context);
      setLive(res.session || null);
      setResult(res.analysis || null);
    } catch {
      setFailed("The analysis couldn't be generated. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  async function commit() {
    setBusy("commit");
    setFailed("");
    try {
      const s = await api.commitSession(id);
      setLive(s || null);
      navigate(`/dashboard/${id}`);
    } catch {
      setFailed("Couldn't commit to strategy. Try again.");
      setBusy(null);
    }
  }

  return (
    <FrameworkFrame
      tool="swot"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={swotSteps(session, analysis)}
      currentStep={stage}
      onStepChange={(k) => {
        if (k === "strategy" && session.committed) navigate(`/dashboard/${id}`);
        else document.getElementById(`swot-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      data={{ contextText: context, quadrants: analysis?.quadrants }}
    >
      <div className="grid gap-4 p-4 md:p-5 xl:grid-cols-[minmax(300px,400px)_minmax(0,1fr)]">
        <section id="swot-context" aria-labelledby="swot-ctx-h" className={`${card} flex flex-col gap-3 p-4`}>
          <div>
            <h2 id="swot-ctx-h" className="text-[15px] font-semibold text-ink">Describe your situation</h2>
            <p className="text-[13px] text-ink-3">What you do, for whom, and the decision in front of you. Notes or a plan excerpt work too.</p>
          </div>
          <textarea
            aria-label="Describe your situation"
            value={context}
            onChange={(e) => update({ contextText: e.target.value })}
            rows={14}
            placeholder="e.g. We roast specialty coffee and sell through two cafes. We're deciding whether to launch home subscriptions next quarter."
            className="w-full flex-1 resize-y rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none"
          />
          <button type="button" onClick={generate} disabled={busy !== null || !context.trim()} className={`${btnPrimary} justify-center disabled:opacity-50`}>
            <Icon name="grid_view" className="text-[18px]" />
            {busy === "generate" ? "Generating…" : analysis ? "Generate again" : "Generate the analysis"}
          </button>
        </section>

        <div id="swot-analysis" className="flex flex-col gap-3">
          {failed && <p role="alert" className="rounded-[10px] bg-flag-tint px-3 py-2 text-sm text-flag">{failed}</p>}
          <SwotGrid analysis={analysis} empty={busy === "generate" ? "Working it out…" : "Describe your situation, then generate the analysis."} />
          {analysis && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {session.committed ? (
                <Link to={`/dashboard/${id}`} className={btnPrimary}>
                  <Icon name="flag" className="text-[18px]" /> See your strategy
                </Link>
              ) : (
                <>
                  <p className="mr-auto text-[13px] text-ink-3">Happy with this? Commit it to see the strategies it points to.</p>
                  <button type="button" onClick={commit} disabled={busy !== null} className={`${btnPrimary} disabled:opacity-50`}>
                    <Icon name="check_circle" className="text-[18px]" /> Commit to strategy
                  </button>
                </>
              )}
            </div>
          )}
          {!analysis && stage === "strategy" && (
            <Link to={`/dashboard/${id}`} className={`${btn} self-end`}>See your strategy</Link>
          )}
        </div>
      </div>
    </FrameworkFrame>
  );
}
