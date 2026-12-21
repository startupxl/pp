import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint } from "../components/blocks";
import { btnPrimary, card } from "../components/ui";
import { CENTER, HORIZONS, KEYS, classify, mix, readMix } from "./threeHorizons/model";

const COACH_ACTIONS = [{ type: "add_initiative", label: "Add this initiative", payload: `{"name": "the initiative", "horizon": one of ${JSON.stringify(KEYS)}}` }];
const BAR = { h1: "bg-ink", h2: "bg-accent", h3: "bg-glow-1" };
const EXAMPLE = { h1: "“Redesign the mortgage app”", h2: "“Card for freelancers”", h3: "“Embedded finance for marketplaces”" };

export default function ThreeHorizons() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [name, setName] = useState("");

  if (loading || notFound || !data) return <FramePlaceholder tool="three_horizons" loading={loading} error={error} onRetry={reload} />;

  const list = Array.isArray(data.initiatives) ? data.initiatives : [];
  const m = mix(list);
  const setList = (next) => update((d) => ({ ...d, initiatives: next }));
  const setAt = (i, patch) => setList(list.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const addOne = (n, horizon = "h1") =>
    setList([{ id: `h${Date.now()}`, name: n, x: horizon === "h1" ? 15 : CENTER[horizon], y: Math.round(30 + Math.random() * 40), addedAt: new Date().toISOString() }, ...list]);

  function applySuggestion(s) {
    const p = s.action?.payload || {};
    if (s.action?.type !== "add_initiative" || !String(p.name || "").trim()) return false;
    addOne(String(p.name).trim(), KEYS.includes(p.horizon) ? p.horizon : "h1");
    return true;
  }

  return (
    <FrameworkFrame tool="three_horizons" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard label="Your mix" value={m.total ? `${m.h1}% · ${m.h2}% · ${m.h3}%` : "—"} sub={readMix(m)}>
          <div className="mt-2 grid gap-1.5 sm:max-w-xl">
            {KEYS.map((k) => (
              <div key={k} className="grid grid-cols-[96px_1fr_72px] items-center gap-2 text-xs">
                <span className="text-line-2">{HORIZONS[k].short}</span>
                <span className="relative h-2 rounded-full bg-white/15" aria-hidden="true">
                  <span className={`absolute inset-y-0 left-0 rounded-full ${k === "h1" ? "bg-white" : k === "h2" ? "bg-glow-1" : "bg-glow-2"}`} style={{ width: `${m[k]}%` }} />
                  <span className="absolute -top-0.5 h-3 w-0.5 bg-glow-3" style={{ left: `${HORIZONS[k].target}%` }} />
                </span>
                <span className="mono text-right text-line-2">{m[k]}% / {HORIZONS[k].target}%</span>
              </div>
            ))}
          </div>
        </AnswerCard>

        <form
          aria-label="Add an initiative"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addOne(name.trim());
            setName("");
          }}
          className="flex flex-wrap gap-2"
        >
          <input aria-label="Initiative name" placeholder="New initiative, e.g. card for freelancers" value={name} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-[1_1_240px] rounded-[10px] border border-line-2 bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none" />
          <button type="submit" className={btnPrimary}>Add to horizon 1</button>
        </form>

        <div className="grid gap-3 lg:grid-cols-3">
          {KEYS.map((k) => {
            const items = list.map((it, i) => [it, i]).filter(([it]) => classify(it?.x) === k);
            return (
              <section key={k} aria-label={HORIZONS[k].label} className={`${card} flex flex-col p-4`}>
                <div className="flex items-baseline gap-2">
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${BAR[k]}`} />
                  <h2 className="text-[15px] font-semibold text-ink">{HORIZONS[k].label}</h2>
                  <span className="mono ml-auto text-[13px] text-ink-3">target {HORIZONS[k].target}%</span>
                </div>
                {items.length === 0 && <EmptyHint example={EXAMPLE[k]} className="mt-2">Nothing here yet.</EmptyHint>}
                <ul className="mt-2 flex flex-col gap-2">
                  {items.map(([it, i]) => (
                    <li key={i} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-2">
                      <span className="min-w-0 flex-1 text-sm font-medium text-ink">{it.name || "Untitled"}</span>
                      <select
                        aria-label={`Horizon, ${it.name || "untitled"}`}
                        value={k}
                        onChange={(e) => setAt(i, { x: CENTER[e.target.value] })}
                        className="rounded-[8px] border border-line-2 bg-bg px-1.5 py-1 text-xs text-ink-2"
                      >
                        {KEYS.map((o) => <option key={o} value={o}>{`H${o[1]}`}</option>)}
                      </select>
                      <button type="button" aria-label={`Remove ${it.name || "initiative"}`} onClick={() => setList(list.filter((_, j) => j !== i))} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                        <Icon name="close" className="text-[17px]" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </FrameworkFrame>
  );
}
