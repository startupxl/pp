import { Link, useNavigate, useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard } from "../components/blocks";
import { btn, btnPrimary, card } from "../components/ui";
import SwotGrid from "./swot/SwotGrid";
import { swotSteps } from "./Workshop";

// Engine titles and tags arrive in Title Case / CAPS; show them in sentence case.
const sentence = (s) => {
  const t = String(s || "").toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export default function Dashboard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loading, notFound, error, reload, doc, data, title, saveState, rename, retry } = useFrameworkDoc({ source: "session", id, defaults: () => ({}) });

  if (loading || notFound || !data) return <FramePlaceholder tool="swot" loading={loading} error={error} onRetry={reload} />;

  const analysis = doc?.analysis || null;
  const insights = Array.isArray(analysis?.insights) ? analysis.insights : [];

  return (
    <FrameworkFrame
      tool="swot"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={swotSteps(doc, analysis)}
      currentStep="strategy"
      onStepChange={(k) => k !== "strategy" && navigate(`/workshop/${id}`)}
      data={{ contextText: doc?.contextText, quadrants: analysis?.quadrants }}
    >
      {!analysis ? (
        <div className="mx-auto flex max-w-[460px] flex-col items-center gap-3 px-4 py-16 text-center">
          <h2 className="text-xl font-semibold text-ink">No analysis yet</h2>
          <p className="text-sm text-ink-3">Describe your situation in the workshop and generate the analysis first. Your strategy shows up here once you commit to it.</p>
          <Link to={`/workshop/${id}`} className={btnPrimary}>Go to the workshop</Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4 p-4 md:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
            <AnswerCard label="Summary" className="flex-1">
              <p className="text-lg font-semibold leading-snug">{analysis.executiveSummary || "Generate the analysis again to get a summary."}</p>
              <p className="mt-1 text-xs text-line-2">{doc.committed ? "Committed to strategy" : "Not committed yet"}</p>
            </AnswerCard>
            <Link to={`/workshop/${id}`} className={`${btn} self-start`}>
              <Icon name="edit" className="text-[18px]" /> Edit the context
            </Link>
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <SwotGrid analysis={analysis} />
            <section aria-labelledby="swot-strat-h" className={`${card} flex flex-col gap-3 p-4`}>
              <div>
                <h2 id="swot-strat-h" className="text-[15px] font-semibold text-ink">Strategies</h2>
                <p className="text-[13px] text-ink-3">Where the analysis points. Turn each into an owner and a date.</p>
              </div>
              <ul className="flex flex-col gap-2">
                {insights.map((s, i) => (
                  <li key={i} className="rounded-[12px] border border-line p-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <Icon name={s.icon || "flag"} className="text-[18px] text-accent" />
                      {sentence(s.title)}
                    </p>
                    {s.body && <p className="mt-1 text-sm text-ink-2">{s.body}</p>}
                    {Array.isArray(s.tags) && s.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {s.tags.map((t) => (
                          <span key={t} className="rounded-full bg-bg-soft px-2 py-0.5 text-xs text-ink-2">{sentence(t)}</span>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </FrameworkFrame>
  );
}
