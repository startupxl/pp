import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint, ProgressField } from "../components/blocks";
import { btn, card } from "../components/ui";
import { analyzeKeyResults, statusFor } from "./okr/model";

const COACH_ACTIONS = [{ type: "add_key_result", label: "Add this key result", payload: '{"title": "a number you can check", "owner": "who owns it"}' }];
const CONFIDENCE = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const defaults = (stored) => ({ ...stored, keyResults: Array.isArray(stored.keyResults) ? stored.keyResults : [] });

const newKr = (title = "", owner = "") => ({ id: `kr${Date.now()}`, title, owner, targetDate: "", progress: 0, confidence: 0.7, tags: [] });

function KeyResultRow({ kr, index, onChange, onRemove }) {
  const name = kr.title || `Key result ${index + 1}`;
  const conf = Number.isFinite(Number(kr.confidence)) && kr.confidence !== "" && kr.confidence !== null ? kr.confidence : undefined;
  const options = conf !== undefined && conf !== null && conf !== "" && !CONFIDENCE.includes(Number(conf)) ? [...CONFIDENCE, Number(conf)].sort((a, b) => a - b) : CONFIDENCE;
  return (
    <li className={`${card} flex flex-col gap-3 p-4`}>
      <div className="flex items-start gap-2">
        <input aria-label={`Key result ${index + 1}`} value={kr.title ?? ""} placeholder="A number you can check, e.g. 40 paying clinics by 30 September" onChange={(e) => onChange({ title: e.target.value })} className={`${field} flex-1 font-semibold`} />
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className="grid h-9 w-9 flex-none place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
          <Icon name="close" className="text-[18px]" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input aria-label={`Owner, ${name}`} value={kr.owner ?? ""} placeholder="Owner" onChange={(e) => onChange({ owner: e.target.value })} className={`${field} flex-[1_1_120px]`} />
        <input aria-label={`Target date, ${name}`} value={kr.targetDate ?? ""} placeholder="Target date, e.g. 30 Sep" onChange={(e) => onChange({ targetDate: e.target.value })} className={`${field} flex-[1_1_120px]`} />
        <label className="flex items-center gap-2 text-[13px] text-ink-3">
          Confidence
          <select aria-label={`Confidence, ${name}`} value={conf === undefined || conf === null || conf === "" ? "" : Number(conf)} onChange={(e) => onChange({ confidence: Number(e.target.value) })} className={field}>
            {(conf === undefined || conf === null || conf === "") && <option value="">Not set</option>}
            {options.map((c) => (
              <option key={c} value={c}>{Math.round(c * 100)}%</option>
            ))}
          </select>
        </label>
      </div>
      <ProgressField label={`Progress, ${name}`} value={kr.progress ?? 0} onChange={(v) => onChange({ progress: v })} />
      {Array.isArray(kr.tags) && kr.tags.length > 0 && (
        <ul aria-label={`Tags, ${name}`} className="flex flex-wrap gap-1.5">
          {kr.tags.map((t, i) => (
            <li key={i} className="rounded-full bg-bg-soft px-2.5 py-0.5 text-xs text-ink-2">{t}</li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Okr() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="okr" loading={loading} error={error} onRetry={reload} />;

  const krs = data.keyResults;
  const a = analyzeKeyResults(krs);
  const status = statusFor(a.avgProgress);
  const list = (d) => (Array.isArray(d.keyResults) ? d.keyResults : krs);
  const setAt = (i, patch) => update((d) => ({ ...d, keyResults: list(d).map((k, j) => (j === i ? { ...k, ...patch } : k)) }));
  const removeAt = (i) => update((d) => ({ ...d, keyResults: list(d).filter((_, j) => j !== i) }));
  const addOne = (t, o) => update((d) => ({ ...d, keyResults: [...list(d), newKr(t, o)] }));

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type !== "add_key_result" || !String(p.title || "").trim()) return false;
    addOne(String(p.title).trim(), String(p.owner || "").trim());
    return true;
  }

  return (
    <FrameworkFrame tool="okr" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <section aria-labelledby="okr-objective" className={`${card} p-4`}>
          <h2 id="okr-objective" className="mb-1 text-[13px] font-semibold text-ink-3">Objective</h2>
          <textarea
            aria-label="Objective"
            rows={2}
            value={data.objective ?? ""}
            placeholder="Where you want to be, in one line"
            onChange={(e) => update((d) => ({ ...d, objective: e.target.value }))}
            className="w-full resize-none border-0 bg-transparent text-xl font-semibold leading-snug text-ink outline-none placeholder:text-ink-3 md:text-2xl"
          />
          {!String(data.objective || "").trim() && (
            <EmptyHint example="Become the default scheduling tool for UK dental clinics">Write where you want to be in one line.</EmptyHint>
          )}
        </section>

        <AnswerCard label="Progress" value={krs.length ? `${a.avgProgress}%` : "—"} sub={a.insight}>
          {krs.length > 0 && <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${status.tone}`}>{status.label}</span>}
        </AnswerCard>

        <section aria-labelledby="okr-krs" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="okr-krs" className="text-[15px] font-semibold text-ink">Key results</h2>
            <button type="button" onClick={() => addOne("", "")} className={btn}>
              <Icon name="add" className="text-[18px]" /> Add a key result
            </button>
          </div>
          {krs.length === 0 ? (
            <EmptyHint example="40 paying clinics by 30 September">Add two to four numbers that would prove you got there.</EmptyHint>
          ) : (
            <ul aria-label="Key results" className="flex flex-col gap-3">
              {krs.map((kr, i) => (
                <KeyResultRow key={kr.id ?? i} kr={kr} index={i} onChange={(patch) => setAt(i, patch)} onRemove={() => removeAt(i)} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </FrameworkFrame>
  );
}
