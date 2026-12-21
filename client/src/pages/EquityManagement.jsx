import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { card, btn, btnSm } from "../components/ui";
import { AnswerCard, NumberField, LineField, EmptyHint } from "../components/blocks";
import { pct } from "../lib/format";
import { num } from "../lib/num";
import { analyzeEquity, withDefaults, SHARE_CLASSES } from "./equity/model";

const COACH_ACTIONS = [
  { type: "add_shareholder", label: "Add to the cap table", payload: '{"name": "who", "type": "Common, Preferred (A) or Preferred (B)", "shares": 0}' },
];

const SEGMENTS = ["bg-accent", "bg-success", "bg-warn", "bg-ink-3", "bg-flag", "bg-ink"];
const field = "min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";
const list = (v) => (Array.isArray(v) ? v : []);
const shareCount = (n) => Math.round(num(n)).toLocaleString("en-US");
const holderName = (h, i) => String(h?.name ?? "").trim() || `shareholder ${i + 1}`;

function ClassSelect({ label, value, onChange }) {
  const stored = String(value ?? "");
  const options = stored && !SHARE_CLASSES.includes(stored) ? [...SHARE_CLASSES, stored] : SHARE_CLASSES;
  return (
    <select aria-label={label} value={stored} onChange={(e) => onChange(e.target.value)} className={field}>
      {!stored && <option value="">Choose a class</option>}
      {options.map((c) => (
        <option key={c} value={c}>{c}</option>
      ))}
    </select>
  );
}

function AddHolder({ onAdd }) {
  const [draft, setDraft] = useState({ name: "", type: "Common", shares: "" });
  return (
    <form
      aria-label="Add a shareholder"
      onSubmit={(e) => {
        e.preventDefault();
        if (!draft.name.trim()) return;
        onAdd({ name: draft.name.trim(), type: draft.type, shares: num(draft.shares) });
        setDraft({ name: "", type: "Common", shares: "" });
      }}
      className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_150px_150px_auto]"
    >
      <input aria-label="New shareholder" placeholder="e.g. Dana Lee" value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} className={`${field} col-span-2 sm:col-span-1`} />
      <ClassSelect label="New shareholder, class" value={draft.type} onChange={(type) => setDraft((d) => ({ ...d, type }))} />
      <NumberField label="New shareholder, shares" suffix="shares" value={draft.shares} keepString onChange={(shares) => setDraft((d) => ({ ...d, shares }))} />
      <button type="submit" className={`${btn} ${btnSm} col-span-2 justify-center sm:col-span-1`}>
        <Icon name="add" className="text-[16px]" /> Add shareholder
      </button>
    </form>
  );
}

export default function EquityManagement() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="equity_management" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeEquity(data);
  const holders = list(data.shareholders);
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setHolder = (i, patch) => update((d) => ({ ...d, shareholders: list(d.shareholders).map((h, j) => (j === i ? { ...h, ...patch } : h)) }));
  const removeHolder = (i) => update((d) => ({ ...d, shareholders: list(d.shareholders).filter((_, j) => j !== i) }));
  const addHolder = (h) => update((d) => ({ ...d, shareholders: [...list(d.shareholders), { id: `s${Date.now()}`, ...h }] }));
  const newName = String(data.newRoundHolderName ?? "").trim() || "The new investor";

  function applySuggestion(s) {
    if (s.action?.type !== "add_shareholder") return false;
    const p = s.action.payload || {};
    const name = coachText(p.name);
    const type = coachText(p.type) || "Common";
    const shares = coachNumber(p.shares, 0);
    if (!name || !SHARE_CLASSES.includes(type) || shares === null) return false;
    addHolder({ name, type, shares });
    return true;
  }

  return (
    <FrameworkFrame
      tool="equity_management"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <AnswerCard
            label="Founders own"
            value={pct(a.founderPct, 1)}
            sub={`Investors ${pct(a.investorPct, 1)}. Option pool ${pct(a.esopPct, 1)}. ${shareCount(a.totalShares)} shares.`}
          >
            <p className="text-xs text-line-2">Founders are common shareholders with "Founder" in their name.</p>
          </AnswerCard>
          <section className={`${card} p-4`} aria-labelledby="eq-split">
            <h2 id="eq-split" className="mb-3 text-[15px] font-bold text-ink">Who owns what</h2>
            <div className="flex h-4 overflow-hidden rounded-full bg-bg-soft" aria-hidden="true">
              {a.preRound.map((h, i) => (
                <span key={i} className={i === a.preRound.length - 1 ? "bg-line-2" : SEGMENTS[i % SEGMENTS.length]} style={{ width: `${h.ownership}%` }} />
              ))}
            </div>
            <ul aria-label="Ownership" className="mt-3 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2">
              {a.preRound.map((h, i) => (
                <li key={i} className="flex min-w-0 items-center gap-2">
                  <i aria-hidden="true" className={`h-2.5 w-2.5 flex-none rounded-sm ${i === a.preRound.length - 1 ? "bg-line-2" : SEGMENTS[i % SEGMENTS.length]}`} />
                  <span className="truncate text-ink">{i === a.preRound.length - 1 ? "Option pool" : holderName(h, i)}</span>
                  <span className="mono ml-auto text-ink-2">{pct(h.ownership, 1)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section className={`${card} min-w-0 p-4`} aria-labelledby="eq-table">
            <h2 id="eq-table" className="mb-2 text-[15px] font-bold text-ink">Cap table</h2>
            {holders.length === 0 ? (
              <EmptyHint example="Jane Doe (Founder), Common, 4,500,000 shares">Add your first shareholder below.</EmptyHint>
            ) : (
              <ul aria-label="Shareholders" className="flex flex-col divide-y divide-line">
                {holders.map((h, i) => {
                  const name = holderName(h, i);
                  return (
                    <li key={i} className="grid grid-cols-2 items-center gap-2 py-2.5 sm:grid-cols-[minmax(0,1fr)_150px_140px_64px_32px]">
                      <LineField label={`Shareholder ${i + 1}`} value={String(h?.name ?? "")} onChange={(v) => setHolder(i, { name: v })} className="col-span-2 sm:col-span-1" />
                      <ClassSelect label={`Share class, ${name}`} value={h?.type} onChange={(type) => setHolder(i, { type })} />
                      <NumberField label={`Shares, ${name}`} suffix="shares" value={h?.shares} onChange={(shares) => setHolder(i, { shares })} />
                      <span className="mono text-sm text-ink-2 sm:text-right">{pct(a.preRound[i].ownership, 1)}</span>
                      <button
                        type="button"
                        aria-label={`Remove shareholder ${i + 1}`}
                        onClick={() => removeHolder(i)}
                        className="grid h-8 w-8 place-items-center justify-self-end rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
                      >
                        <Icon name="close" className="text-[17px]" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <AddHolder onAdd={addHolder} />
            <label className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 text-sm text-ink">
              <span>
                Option pool shares <small className="block text-xs text-ink-3">set aside for future hires</small>
              </span>
              <NumberField label="Option pool shares" value={data.esopPoolShares} onChange={(esopPoolShares) => set({ esopPoolShares })} className="w-40" />
            </label>
          </section>

          <section aria-label="Model a new round" className={`${card} flex min-w-0 flex-col gap-3 p-4`}>
            <h2 className="text-[15px] font-bold text-ink">Model a new round</h2>
            <label className="grid grid-cols-[110px_1fr] items-center gap-2 text-sm text-ink">
              New investor
              <input aria-label="New investor" value={String(data.newRoundHolderName ?? "")} onChange={(e) => set({ newRoundHolderName: e.target.value })} className={field} />
            </label>
            <label className="grid grid-cols-[110px_1fr] items-center gap-2 text-sm text-ink">
              New shares
              <NumberField label="New shares" value={data.newRoundShares} onChange={(newRoundShares) => set({ newRoundShares })} />
            </label>
            {a.newShares > 0 ? (
              <>
                <p className="rounded-[10px] bg-accent-tint px-3 py-2 text-sm font-semibold text-ink">
                  {newName} would own {pct(a.newHolderPostOwnership, 1)}
                </p>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-ink-3">
                      <th className="py-1 font-normal">Holder</th>
                      <th className="py-1 text-right font-normal">Now</th>
                      <th className="py-1 text-right font-normal">After</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.postRound.map((h, i) => (
                      <tr key={i} className="border-t border-line">
                        <td className="max-w-0 truncate py-1.5 text-ink">{i === a.postRound.length - 1 ? "Option pool" : holderName(h, i)}</td>
                        <td className="mono py-1.5 text-right text-ink-2">{pct(h.ownership, 1)}</td>
                        <td className="mono py-1.5 text-right text-ink">{pct(h.postOwnership, 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[13px] text-ink-2">Existing holders lose {Math.abs(a.avgDilution).toFixed(1)} points on average.</p>
              </>
            ) : (
              <p className="text-sm text-ink-3">Enter the shares a new investor would get to see what everyone owns after the round.</p>
            )}
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
