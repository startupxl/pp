import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { AnswerCard, NumberField, Stat } from "../components/blocks";
import { card } from "../components/ui";
import { computeSizing, fmt, sampleSizing, sizeWarning } from "./marketSizing/model";

const defaults = (stored) => ({ ...sampleSizing(), ...stored });
const MARKETS = [
  { key: "tam", name: "Total market (TAM)", def: "Everyone who could ever buy this, worldwide or in your country.", example: "8,000 clinics × $2,500 a year" },
  { key: "sam", name: "Serviceable market (SAM)", def: "The part you can reach with today's product and channels.", example: "Clinics with 1–5 practitioners" },
  { key: "som", name: "Obtainable share (SOM)", def: "What you could realistically win in the next 3 to 5 years.", example: "5% of the serviceable market" },
];

export default function MarketSizing() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="market_sizing" loading={loading} error={error} onRetry={reload} />;

  const s = computeSizing(data);
  const warning = sizeWarning(data);
  const set = (key) => (v) => update((d) => ({ ...d, [key]: v }));
  // Circle sizes by area, with a floor so small markets stay visible.
  const r = (v) => (s.tam > 0 ? Math.max(14, Math.sqrt(Math.min(1, v / s.tam)) * 100) : 100);

  return (
    <FrameworkFrame tool="market_sizing" title={title} saveState={saveState} onRename={rename} onRetry={retry} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
          <AnswerCard label="You can realistically reach" value={s.som > 0 ? `${fmt(s.som)} a year` : "—"} sub={s.summary} className="sm:col-span-2 xl:col-span-1" />
          <Stat label="Target share" value={s.complete ? `${s.somOfSamPct.toFixed(1)}%` : "—"} sub={s.complete ? `of the serviceable market. ${s.classification}.` : "of the serviceable market"} />
          <Stat label="Serviceable share" value={s.complete ? `${s.samOfTamPct.toFixed(1)}%` : "—"} sub="of the total market" />
        </div>

        {warning && (
          <p role="alert" className="flex items-center gap-2 rounded-[10px] border border-flag/30 bg-flag-tint px-3 py-2 text-sm text-flag">
            <Icon name="error" className="text-[18px]" />{warning}
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section aria-labelledby="ms-circles" className={`${card} flex flex-col items-center p-4`}>
            <h2 id="ms-circles" className="mb-3 self-start text-[15px] font-semibold text-ink">How the markets nest</h2>
            <div className="relative aspect-square w-full max-w-[340px]" role="img" aria-label={`Total ${fmt(s.tam)}, serviceable ${fmt(s.sam)}, obtainable ${fmt(s.som)}`}>
              {[
                ["tam", "bg-accent-tint border-glow-1", "text-accent"],
                ["sam", "bg-glow-1/60 border-accent/40", "text-accent"],
                ["som", "bg-accent border-accent", "text-white"],
              ].map(([k, tone, text]) => {
                const size = k === "tam" ? 100 : r(s[k]);
                return (
                  <div key={k} className={`absolute bottom-0 left-1/2 flex -translate-x-1/2 items-start justify-center rounded-full border ${tone}`} style={{ width: `${size}%`, height: `${size}%` }}>
                    <span className={`mono mt-[6%] text-xs font-semibold ${text}`}>{k.toUpperCase()} {fmt(s[k])}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="ms-in" className={`${card} flex flex-col gap-3 p-4`}>
            <h2 id="ms-in" className="text-[15px] font-semibold text-ink">Your markets, a year</h2>
            {MARKETS.map((m) => (
              <label key={m.key} className="flex flex-col gap-1">
                <span className="text-[13px] font-medium text-ink">{m.name}</span>
                <span className="text-xs text-ink-3">{m.def} For example: {m.example}.</span>
                <NumberField label={m.name} prefix="$" value={data[m.key] ?? ""} onChange={set(m.key)} min={0} />
              </label>
            ))}
            <label className="flex flex-col gap-1">
              <span className="text-[13px] font-medium text-ink">Sources and working</span>
              <textarea aria-label="Sources and working" value={data.notes || ""} onChange={(e) => set("notes")(e.target.value)} rows={3} placeholder="How you worked each number out, with sources and dates" className="resize-y rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none" />
            </label>
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
