import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { coachNumber, coachText } from "../lib/coach";
import { card } from "../components/ui";
import { AnswerCard, EmptyHint, ItemList, LineField, NumberField, Stat } from "../components/blocks";
import { money } from "../lib/format";
import { analyzeHealth, healthTier, withDefaults } from "./customerHealth/model";

const COACH_ACTIONS = [
  { type: "add_account", label: "Add this account", payload: '{"name": "account name", "score": 0, "arr": 0, "nextStep": "what to do next"}' },
];

const TIER_STYLE = {
  Stable: "bg-success-tint text-success-ink",
  "At risk": "bg-warn-tint text-ink",
  Critical: "bg-flag-tint text-flag",
  "Not scored": "bg-bg-soft text-ink-2",
};
const EXPANSION_TYPES = ["Upsell", "Cross-sell"];
const RENEWAL_FIELDS = [
  { key: "name", label: "Account", type: "text", placeholder: "e.g. Acme Global" },
  { key: "amount", label: "Amount", type: "number", prefix: "$", width: "w-36 flex-none" },
  { key: "date", label: "Date", type: "text", placeholder: "e.g. Jan 15", width: "w-28 flex-none" },
  { key: "status", label: "Status", type: "text", placeholder: "e.g. On track", width: "w-36 flex-none" },
];

const list = (v) => (Array.isArray(v) ? v : []);
const accountName = (a, i) => String(a?.name ?? "").trim() || `account ${i + 1}`;
const field = "w-full min-w-0 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

function Labelled({ text, className = "", children }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <span className="mb-0.5 block text-xs text-ink-3" aria-hidden="true">{text}</span>
      {children}
    </div>
  );
}

function Accounts({ accounts, onSet, onRemove }) {
  if (accounts.length === 0) return <EmptyHint example="Starlight Interactive, Enterprise, health 92, $85,000 a year">Add the accounts you look after.</EmptyHint>;
  return (
    <ul aria-label="Accounts" className="flex flex-col gap-2">
      {accounts.map((a, i) => {
        const name = accountName(a, i);
        const tier = healthTier(a?.score);
        return (
          <li key={i} className="grid grid-cols-2 items-start gap-2 rounded-[12px] border border-line p-3 lg:grid-cols-[minmax(0,1.3fr)_110px_150px_130px_90px_minmax(0,1.3fr)_32px]">
            <Labelled text="Account" className="col-span-2 lg:col-span-1">
              <LineField label={`Account ${i + 1}`} value={String(a?.name ?? "")} onChange={(v) => onSet(i, { name: v })} className="w-full" />
            </Labelled>
            <Labelled text="Tier">
              <input aria-label={`Tier, ${name}`} value={String(a?.tier ?? "")} placeholder="e.g. Growth" onChange={(e) => onSet(i, { tier: e.target.value })} className={field} />
            </Labelled>
            <Labelled text="Health">
              <div className="flex items-center gap-1.5">
                <NumberField label={`Health, ${name}`} allowBlank value={a?.score} min="0" max="100" onChange={(score) => onSet(i, { score })} className="w-[70px] flex-none" />
                <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-medium leading-tight ${TIER_STYLE[tier]}`}>{tier}</span>
              </div>
            </Labelled>
            <Labelled text="ARR">
              <NumberField label={`ARR, ${name}`} prefix="$" value={a?.arr} onChange={(arr) => onSet(i, { arr })} />
            </Labelled>
            <Labelled text="Tickets, 7 days">
              <NumberField label={`Tickets this week, ${name}`} value={a?.tickets7d} min="0" onChange={(tickets7d) => onSet(i, { tickets7d })} />
            </Labelled>
            <Labelled text="Next step" className="col-span-2 lg:col-span-1">
              <LineField label={`Next step, ${name}`} value={String(a?.nextStep ?? "")} placeholder="What happens next" onChange={(v) => onSet(i, { nextStep: v })} className="w-full" />
            </Labelled>
            <button
              type="button"
              aria-label={`Remove account ${i + 1}`}
              onClick={() => onRemove(i)}
              className="col-start-2 mt-5 grid h-8 w-8 place-items-center justify-self-end rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag lg:col-start-auto"
            >
              <Icon name="close" className="text-[17px]" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function CustomerHealthScorecard() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="customer_health_scorecard" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeHealth(data);
  const accounts = list(data.accounts);
  const expansions = list(data.expansions);
  const typeOptions = [...new Set([...EXPANSION_TYPES, ...expansions.map((e) => String(e?.type ?? "")).filter(Boolean)])].map((t) => ({ value: t, label: t }));
  const expansionFields = [
    { key: "name", label: "Account", type: "text", placeholder: "e.g. Prism Data" },
    { key: "amount", label: "Amount", type: "number", prefix: "$", width: "w-36 flex-none" },
    { key: "trigger", label: "What suggests they need more", type: "text", placeholder: "e.g. Storage at 95% of plan" },
    { key: "type", label: "Type", type: "select", options: typeOptions, width: "w-36 flex-none" },
  ];

  const setList = (key) => (items) => update((d) => ({ ...d, [key]: items }));
  const setAccount = (i, patch) => update((d) => ({ ...d, accounts: list(d.accounts).map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const removeAccount = (i) => update((d) => ({ ...d, accounts: list(d.accounts).filter((_, j) => j !== i) }));
  const addAccount = (acc) => update((d) => ({ ...d, accounts: [...list(d.accounts), { id: `a${Date.now()}`, name: "", tier: "", score: "", arr: 0, tickets7d: 0, nextStep: "", ...acc }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_account") return false;
    const p = s.action.payload || {};
    const name = coachText(p.name);
    const score = coachNumber(p.score, "");
    const arr = coachNumber(p.arr, 0);
    if (!name || score === null || arr === null) return false;
    addAccount({ name, score: score === "" ? "" : Math.min(100, Math.max(0, score)), arr, nextStep: coachText(p.nextStep) });
    return true;
  }

  const criticalCount = a.critical.length;
  const avgText = a.scoredCount ? ` Average health ${a.avgScore}.` : "";

  return (
    <FrameworkFrame
      tool="customer_health_scorecard"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <AnswerCard
            label="Revenue at risk"
            value={money(a.criticalArr)}
            unit="a year"
            sub={
              criticalCount
                ? `${criticalCount} critical account${criticalCount === 1 ? "" : "s"} (health under 40).${avgText}`
                : `No critical accounts.${avgText}`
            }
            className="sm:col-span-3 xl:col-span-1"
          />
          <Stat label="Average health" value={a.scoredCount ? `${a.avgScore} / 100` : "—"} sub={`${a.scoredCount} of ${accounts.length} scored`} />
          <Stat label="Renewals coming up" value={money(a.renewalTotal)} sub={`${list(data.renewals).length} renewals`} />
          <Stat label="Expansion pipeline" value={money(a.expansionTotal)} sub={`${expansions.length} ideas`} />
        </div>

        <section className={`${card} p-4`} aria-labelledby="ch-accounts">
          <h2 id="ch-accounts" className="text-[15px] font-bold text-ink">Accounts</h2>
          <p className="mb-2 text-[13px] text-ink-3">Health 70 and up is stable, 40 to 69 at risk, under 40 critical. Leave it blank until you've scored it.</p>
          <Accounts accounts={accounts} onSet={setAccount} onRemove={removeAccount} />
          <button type="button" onClick={() => addAccount({})} className="mt-2 inline-flex items-center gap-1.5 rounded-[10px] px-2 py-1.5 text-sm font-semibold text-accent hover:bg-accent-tint">
            <Icon name="add" className="text-[18px]" /> Add account
          </button>
        </section>

        <div className="grid items-start gap-4 xl:grid-cols-2">
          <section className={`${card} min-w-0 p-4`} aria-labelledby="ch-renewals">
            <h2 id="ch-renewals" className="mb-2 text-[15px] font-bold text-ink">Renewals</h2>
            <ItemList label="Renewals" itemLabel="renewal" items={list(data.renewals)} onChange={setList("renewals")} fields={RENEWAL_FIELDS} nameKey="name" idPrefix="r" addLabel="Add renewal" empty="No renewals listed yet." />
          </section>
          <section className={`${card} min-w-0 p-4`} aria-labelledby="ch-expansion">
            <h2 id="ch-expansion" className="mb-2 text-[15px] font-bold text-ink">Expansion</h2>
            <ItemList label="Expansion" itemLabel="expansion idea" items={expansions} onChange={setList("expansions")} fields={expansionFields} nameKey="name" idPrefix="e" addLabel="Add expansion idea" empty="No expansion ideas yet." />
          </section>
        </div>
      </div>
    </FrameworkFrame>
  );
}
