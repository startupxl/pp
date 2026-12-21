import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, Stat } from "../components/blocks";
import { btnSm, card } from "../components/ui";
import { analyzeBluf } from "./bluf/model";

const COACH_ACTIONS = [{ type: "add_opening", label: "Put this first", payload: '{"text": "the opening sentence"}' }];
const field = "w-full rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const defaults = (stored) => ({ draftText: "", subjectLine: "", ...stored });

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      onClick={() => Promise.resolve(navigator.clipboard?.writeText(text)).then(() => setCopied(true)).catch(() => {})}
      className={`${btnSm} mt-3 inline-flex items-center gap-1.5 rounded-[10px] border border-white/25 font-semibold text-white hover:bg-white/10`}
    >
      <Icon name={copied ? "check" : "content_copy"} className="text-[16px]" /> {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function BlufWorkshop() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="bluf_workshop" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeBluf(data);
  const set = (key, value) => update((d) => ({ ...d, [key]: value }));

  function applySuggestion(s) {
    const text = String(s.action?.payload?.text || "").trim();
    if (s.action?.type !== "add_opening" || !text) return false;
    update((d) => ({ ...d, draftText: String(d.draftText ?? "").trim() ? `${text}\n\n${d.draftText}` : text }));
    return true;
  }

  return (
    <FrameworkFrame
      tool="bluf_workshop"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Bottom line">
          <p className={`mt-1 text-[17px] font-semibold leading-snug ${a.hasContent ? "text-white" : "text-line-2"}`}>
            {a.hasContent ? a.bluf : "Paste your draft. The bottom line shows here."}
          </p>
          {a.hasContent && <p className="mono mt-1 text-xs text-line-2">Impact {a.impact}%</p>}
          {a.hasContent && <CopyButton text={a.bluf} />}
        </AnswerCard>

        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <section className={`${card} flex flex-col gap-3 p-4`}>
            <label className="flex flex-col gap-1">
              <span className="text-[15px] font-bold text-ink">Your draft</span>
              <textarea rows={14} value={data.draftText ?? ""} placeholder="Paste your email, memo or proposal here" onChange={(e) => set("draftText", e.target.value)} className={`${field} resize-y leading-relaxed`} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[13px] font-semibold text-ink-2">Subject line (optional)</span>
              <input value={data.subjectLine ?? ""} placeholder="Leave blank to use the suggestion" onChange={(e) => set("subjectLine", e.target.value)} className={field} />
            </label>
          </section>

          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Wordiness" value={a.verbosity} />
              <Stat label="Clear ask" value={a.actionability} />
              <Stat label="Words" value={a.wordCount} className="col-span-2" sub={a.hasContent ? `${a.sentenceCount} sentence${a.sentenceCount === 1 ? "" : "s"}` : undefined} />
            </div>
            <section aria-label="Suggested subject" className={`${card} p-4`}>
              <h2 className="text-[15px] font-bold text-ink">Suggested subject</h2>
              <p className={`mt-1 text-sm ${a.hasContent ? "text-ink" : "text-ink-3"}`}>{a.hasContent ? a.subject : "Waiting for your draft."}</p>
            </section>
            {a.hasContent && (
              <section aria-label="Before and after" className={`${card} flex flex-col gap-3 p-4`}>
                <h2 className="text-[15px] font-bold text-ink">Before and after</h2>
                <div>
                  <p className="text-[13px] font-semibold text-ink-3">Before</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-ink-2">{data.draftText}</p>
                </div>
                <div className="border-t border-line pt-3">
                  <p className="text-[13px] font-semibold text-accent">After, bottom line first</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-ink">
                    <strong>{a.bluf}</strong>
                    {"\n\n"}
                    {data.draftText}
                  </p>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </FrameworkFrame>
  );
}
