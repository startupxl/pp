import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import LoopCanvas from "../components/LoopCanvas";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, EmptyHint, Stat } from "../components/blocks";
import { btn, btnPrimary, card } from "../components/ui";
import { analyzeSystem, suggestLeveragePoint } from "./systemsThinking/model";

const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-2 text-sm text-ink focus:border-accent focus:outline-none";

export default function SystemsThinking() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id });
  const [picked, setPicked] = useState(null);
  const [link, setLink] = useState({ from: "", to: "", loop: "reinforcing" });

  if (loading || notFound || !data) return <FramePlaceholder tool="systems_thinking" loading={loading} error={error} onRetry={reload} />;

  const nodes = Array.isArray(data.nodes) ? data.nodes : [];
  const edges = Array.isArray(data.edges) ? data.edges : [];
  const points = Array.isArray(data.leveragePoints) ? data.leveragePoints : [];
  const a = analyzeSystem(nodes, edges);
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const nameOf = (nid) => nodes.find((n) => n.id === nid)?.label || "Removed part";

  const steps = [
    { key: "map", label: "Map the parts", done: nodes.length >= 2 },
    { key: "connect", label: "Connect them", done: edges.length > 0 },
    { key: "leverage", label: "Find leverage points", done: points.length > 0 },
  ];
  const current = picked || steps.find((s) => !s.done)?.key || "leverage";

  function connect(e) {
    e.preventDefault();
    if (!link.from || !link.to || link.from === link.to) return;
    set({ edges: [...edges, { id: `e${Date.now()}`, from: link.from, to: link.to, loop: link.loop }] });
    setLink((l) => ({ ...l, from: "", to: "" }));
  }

  return (
    <FrameworkFrame
      tool="systems_thinking"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={current}
      onStepChange={(k) => {
        setPicked(k);
        document.getElementById(`st-${k}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
          <AnswerCard
            label="Leverage points"
            value={points.length}
            sub={points[0] ? `Top: ${points[0].title}` : edges.length ? "Connect the parts, then ask for a suggestion below." : "Map the parts of the system and how they affect each other."}
            className="sm:col-span-2 xl:col-span-1"
          />
          <Stat label="Behaviour" value={a.stability === "Undetermined" ? "—" : a.stability} sub={edges.length ? `${a.reinforcing} reinforcing, ${a.balancing} balancing links` : "Add connections to read it"} />
          <Stat label="Most connected" value={a.hub?.label || "—"} sub={a.hub ? "small changes here spread furthest" : ""} />
        </div>

        <section id="st-map" aria-labelledby="st-map-h" className={`${card} p-4`}>
          <h2 id="st-map-h" className="mb-1 text-[15px] font-semibold text-ink">Map</h2>
          <p className="mb-3 text-[13px] text-ink-3">Stocks build up (cash, customers); flows change them. Drag parts, or select one and use the arrow keys. Use Connect to draw links.</p>
          <LoopCanvas nodes={nodes} onNodesChange={(next) => set({ nodes: next })} edges={edges} onEdgesChange={(next) => set({ edges: next })} />
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section id="st-connect" aria-labelledby="st-connect-h" className={`${card} min-w-0 p-4`}>
            <h2 id="st-connect-h" className="mb-3 text-[15px] font-semibold text-ink">Connections</h2>
            <form aria-label="Add a connection" onSubmit={connect} className="mb-3 flex flex-wrap items-center gap-2">
              <select aria-label="From" value={link.from} onChange={(e) => setLink((l) => ({ ...l, from: e.target.value }))} className={`${field} flex-[1_1_120px]`}>
                <option value="">From…</option>
                {nodes.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
              </select>
              <Icon name="arrow_forward" className="text-[18px] text-ink-3" />
              <select aria-label="To" value={link.to} onChange={(e) => setLink((l) => ({ ...l, to: e.target.value }))} className={`${field} flex-[1_1_120px]`}>
                <option value="">To…</option>
                {nodes.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
              </select>
              <select aria-label="Kind of link" value={link.loop} onChange={(e) => setLink((l) => ({ ...l, loop: e.target.value }))} className={`${field} flex-[1_1_120px]`}>
                <option value="reinforcing">Reinforcing</option>
                <option value="balancing">Balancing</option>
              </select>
              <button type="submit" className={btnPrimary}>Connect</button>
            </form>
            {edges.length === 0 && <EmptyHint example="“New tickets a day → open tickets, reinforcing”">Link two parts where more of one changes the other.</EmptyHint>}
            <ul className="flex flex-col gap-1.5">
              {edges.map((e, i) => (
                <li key={i} className="flex items-center gap-2 rounded-[10px] border border-line px-2.5 py-1.5 text-sm">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${e.loop === "balancing" ? "bg-accent-tint text-accent" : "bg-bg-soft text-ink"}`}>{e.loop === "balancing" ? "Balancing" : "Reinforcing"}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-2">{nameOf(e.from)} → {nameOf(e.to)}</span>
                  <button type="button" aria-label={`Remove link ${nameOf(e.from)} to ${nameOf(e.to)}`} onClick={() => set({ edges: edges.filter((_, j) => j !== i) })} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                    <Icon name="close" className="text-[17px]" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section id="st-leverage" aria-labelledby="st-lev-h" className={`${card} min-w-0 p-4`}>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 id="st-lev-h" className="flex-1 text-[15px] font-semibold text-ink">Where to intervene</h2>
              <button type="button" disabled={!edges.length} onClick={() => set({ leveragePoints: [suggestLeveragePoint(a), ...points] })} className={`${btn} disabled:opacity-50`}>
                Suggest a leverage point
              </button>
            </div>
            {points.length === 0 && <EmptyHint example="“Fix the top 3 causes of tickets”">Places where a small change shifts the whole system.</EmptyHint>}
            <ul className="flex flex-col gap-2">
              {points.map((p, i) => (
                <li key={i} className="flex items-start gap-2 rounded-[10px] border border-line px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{p.title}</p>
                    {p.description && <p className="text-xs text-ink-3">{p.description}</p>}
                    <p className="mt-1 text-xs text-ink-3">{p.priority ? `${p.priority} priority` : ""}{p.impact ? `, impact ${Math.round(Number(p.impact) || 0)} of 100` : ""}</p>
                  </div>
                  <button type="button" aria-label={`Remove ${p.title}`} onClick={() => set({ leveragePoints: points.filter((_, j) => j !== i) })} className="grid h-7 w-7 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag">
                    <Icon name="close" className="text-[17px]" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
