import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint, Stat } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { DIMENSIONS, summarize, verdictFor } from "./vrio/model";

const TONE = {
  bad: "bg-flag-tint text-flag",
  neutral: "bg-bg-soft text-ink-2",
  ok: "bg-warn-tint text-warn",
  warn: "bg-accent-tint text-accent",
  good: "bg-success-tint text-success-ink",
};
const COACH_ACTIONS = [{ type: "add_resource", label: "Add this resource", payload: '{"name": "the resource", "description": "one sentence"}' }];
const blankResource = (name, description) => ({ id: `res${Date.now()}`, name, description, valuable: false, rare: false, inimitable: false, organized: false });

export default function Vrio() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [draft, setDraft] = useState({ name: "", description: "" });

  if (loading || notFound || !data) return <FramePlaceholder tool="vrio" loading={loading} error={error} onRetry={reload} />;

  const resources = Array.isArray(data.resources) ? data.resources : [];
  const s = summarize(resources);
  const setResources = (next) => update((d) => ({ ...d, resources: next }));
  const setAt = (i, patch) => setResources(resources.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  function add(e) {
    e.preventDefault();
    if (!draft.name.trim()) return;
    setResources([...resources, blankResource(draft.name.trim(), draft.description.trim())]);
    setDraft({ name: "", description: "" });
  }

  function applySuggestion(sug) {
    const { name, description } = sug.action?.payload || {};
    if (sug.action?.type !== "add_resource" || !String(name || "").trim()) return false;
    setResources([...resources, blankResource(String(name).trim(), String(description || "").trim())]);
    return true;
  }

  const next = [
    s.protectionPick && `Protect “${s.protectionPick.name}”: it's your strongest advantage. Keep investing in what makes it hard to copy.`,
    s.gapPick && `Put “${s.gapPick.name}” to work: it's valuable, rare and hard to copy, but you aren't set up to use it yet.`,
    s.recommendationPick && `Make “${s.recommendationPick.name}” harder to copy, so its advantage lasts.`,
  ].filter(Boolean);

  return (
    <FrameworkFrame tool="vrio" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <AnswerCard
            label="Sustained advantages"
            value={`${s.sustained} of ${s.total}`}
            sub={s.total ? (s.protectionPick ? `Strongest: ${s.protectionPick.name}` : "None yet. See what to do next below.") : "Add the resources you think set you apart."}
            className="sm:col-span-2 xl:col-span-1"
          />
          <Stat label="Unused potential" value={s.unused} sub="advantages you aren't using" />
          <Stat label="Temporary advantages" value={s.temporary} sub="could be copied" />
          <Stat label="Parity or worse" value={s.parityOrWorse} sub="no edge today" />
        </div>

        <section aria-labelledby="vrio-table" className={`${card} p-4`}>
          <h2 id="vrio-table" className="mb-3 text-[15px] font-semibold text-ink">Your resources</h2>
          {resources.length === 0 && (
            <EmptyHint example="“Ten-year contracts with 14 coffee farms”" className="mb-3">
              Add something you have that rivals don't: a relationship, a skill, data, a location or a brand.
            </EmptyHint>
          )}
          {resources.length > 0 && (
            <div className="relative -mx-4 overflow-x-auto px-4">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-3">
                    <th scope="col" className="py-2 pr-3 font-medium">Resource</th>
                    {DIMENSIONS.map((d) => (
                      <th key={d.key} scope="col" className="px-2 py-2 text-center font-medium" title={d.question}>{d.label}?</th>
                    ))}
                    <th scope="col" className="px-2 py-2 font-medium">Verdict</th>
                    <th scope="col"><span className="sr-only">Remove</span></th>
                  </tr>
                </thead>
                <tbody>
                  {resources.map((r, i) => {
                    const v = verdictFor(r);
                    return (
                      <tr key={i} className="border-b border-line align-top last:border-0">
                        <th scope="row" className="py-2.5 pr-3 text-left font-normal">
                          <span className="block font-semibold text-ink">{r.name || "Untitled resource"}</span>
                          {r.description && <span className="block text-xs text-ink-3">{r.description}</span>}
                        </th>
                        {DIMENSIONS.map((d) => (
                          <td key={d.key} className="px-2 py-2.5 text-center">
                            <button
                              type="button"
                              aria-pressed={Boolean(r[d.key])}
                              aria-label={`${d.label}, ${r.name || "untitled resource"}`}
                              onClick={() => setAt(i, { [d.key]: !r[d.key] })}
                              className={`grid h-8 w-8 place-items-center rounded-full border mx-auto ${r[d.key] ? "border-accent bg-accent text-white" : "border-line-2 text-ink-3 hover:border-ink-3"}`}
                            >
                              <Icon name={r[d.key] ? "check" : "remove"} className="text-[18px]" />
                            </button>
                          </td>
                        ))}
                        <td className="px-2 py-2.5">
                          <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[v.tone]}`}>{v.label}</span>
                        </td>
                        <td className="py-2.5 pl-1">
                          <button type="button" aria-label={`Remove ${r.name || "resource"}`} onClick={() => setResources(resources.filter((_, j) => j !== i))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                            <Icon name="close" className="text-[17px]" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <form aria-label="Add a resource" onSubmit={add} className="mt-3 flex flex-wrap gap-2">
            <input aria-label="Resource name" placeholder="Resource, e.g. our roasting profiles library" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} className="min-w-0 flex-[2_1_220px] rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none" />
            <input aria-label="Resource description" placeholder="Short note (optional)" value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} className="min-w-0 flex-[3_1_220px] rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none" />
            <button type="submit" className={btnPrimary}>Add resource</button>
          </form>
        </section>

        {next.length > 0 && (
          <section aria-labelledby="vrio-next" className={`${card} p-4`}>
            <h2 id="vrio-next" className="mb-2 text-[15px] font-semibold text-ink">What to do next</h2>
            <ul className="flex flex-col gap-1.5 text-sm text-ink-2">
              {next.map((line) => (
                <li key={line} className="flex gap-2"><Icon name="arrow_forward" className="mt-0.5 text-[16px] text-accent" />{line}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </FrameworkFrame>
  );
}
