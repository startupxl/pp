import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import Icon from "../components/Icon";
import Glyph from "../catalog/Glyph";
import FrameworkPreview from "../components/FrameworkPreview";
import { api } from "../api";
import { usePlan } from "../hooks/usePlan";
import { startFrameworkSession } from "../startTool";
import { GOALS, metaFor, whenToUse } from "../catalog/frameworkMeta";
import { searchFrameworks } from "../catalog/suggest";
import { btn, btnPrimary, btnSm, chip, chipOn, card, page } from "../components/ui";

const SORTS = {
  popular: { label: "Most used", fn: (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) },
  az: { label: "A to Z", fn: (a, b) => a.name.localeCompare(b.name) },
  short: { label: "Shortest first", fn: (a, b) => (metaFor(a).minutes ?? 99) - (metaFor(b).minutes ?? 99) },
};

function FrameworkCard({ framework, aiIncluded, onStart, onPreview, busy }) {
  const meta = metaFor(framework);
  return (
    <li className={`${card} group relative flex flex-col gap-2.5 p-4 hover:border-accent hover:shadow-[var(--shadow-card)] focus-within:border-accent`}>
      <div className="flex items-start justify-between">
        <span className="grid h-11 w-11 place-items-center rounded-[10px] bg-accent-tint">
          <Glyph kind={meta.glyph} />
        </span>
        {!aiIncluded && <span className="rounded-full bg-bg-soft px-2 py-0.5 text-[11px] font-medium text-ink-3">Coach on Pro</span>}
      </div>
      <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink">{framework.name}</h2>
      <p className="line-clamp-3 text-[13px] text-ink-2">{whenToUse(framework)}</p>
      <div className="flex gap-2 md:opacity-0 md:transition-opacity md:group-hover:opacity-100 md:group-focus-within:opacity-100">
        <button type="button" className={`${btnPrimary} ${btnSm}`} onClick={onStart} disabled={busy} aria-label={`Start ${framework.name}`}>
          Start
        </button>
        <button type="button" className={`${btn} ${btnSm}`} onClick={onPreview} aria-label={`Preview ${framework.name}`}>
          Preview
        </button>
      </div>
      <div className="mono mt-auto flex justify-between border-t border-dashed border-line pt-2 text-xs text-ink-3">
        <span>{meta.minutes ? `${meta.minutes} min` : ""}</span>
        <span>{meta.level}</span>
      </div>
    </li>
  );
}

export default function Library() {
  const navigate = useNavigate();
  const { aiIncluded } = usePlan();
  const [params, setParams] = useSearchParams();
  const [frameworks, setFrameworks] = useState(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("popular");
  const [preview, setPreview] = useState(null);
  const [starting, setStarting] = useState(null);
  const goal = GOALS.some((g) => g.key === params.get("goal")) ? params.get("goal") : null;

  useEffect(() => {
    api.getFrameworks().then((r) => setFrameworks(r?.frameworks || [])).catch(() => setFrameworks([]));
  }, []);

  const all = useMemo(() => frameworks || [], [frameworks]);
  const counts = useMemo(() => {
    const c = {};
    for (const f of all) c[metaFor(f).goal] = (c[metaFor(f).goal] || 0) + 1;
    return c;
  }, [all]);

  const shown = useMemo(() => {
    const inGoal = goal ? all.filter((f) => metaFor(f).goal === goal) : all;
    // A search ranks by relevance; otherwise the chosen sort applies.
    return query.trim() ? searchFrameworks(query, inGoal) : [...inGoal].sort(SORTS[sort].fn);
  }, [all, goal, query, sort]);

  function pickGoal(key) {
    const next = new URLSearchParams(params);
    if (key) next.set("goal", key);
    else next.delete("goal");
    setParams(next, { replace: true });
  }

  async function start(framework) {
    setStarting(framework.tool);
    try {
      await startFrameworkSession(navigate, framework);
    } finally {
      setStarting(null);
    }
  }

  return (
    <Layout>
      <div className={page}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-extrabold tracking-[-0.03em] text-ink">Library</h1>
            <p className="text-ink-2">{frameworks ? `${all.length} frameworks. Pick by what you need to get done.` : "Loading frameworks…"}</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-2">
            <Icon name="tune" className="text-[18px]" />
            <select
              aria-label="Sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 text-sm font-semibold text-ink"
            >
              {Object.entries(SORTS).map(([key, s]) => (
                <option key={key} value={key}>{s.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="relative max-w-xl">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-ink-3" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search frameworks"
            placeholder='Search by name or problem, e.g. "prioritise features"'
            className="w-full rounded-[10px] border border-line-2 bg-bg py-2.5 pl-10 pr-3 text-sm text-ink placeholder:text-ink-3"
          />
        </div>

        <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="Filter by goal">
          <button type="button" aria-pressed={!goal} onClick={() => pickGoal(null)} className={`${chip} ${!goal ? chipOn : ""}`}>
            All <span className="mono text-[11px] opacity-80">{all.length}</span>
          </button>
          {GOALS.map((g) => (
            <button
              key={g.key}
              type="button"
              aria-pressed={goal === g.key}
              onClick={() => pickGoal(goal === g.key ? null : g.key)}
              className={`${chip} ${goal === g.key ? chipOn : ""}`}
            >
              {g.label} <span className="mono text-[11px] opacity-80">{counts[g.key] || 0}</span>
            </button>
          ))}
        </div>

        {frameworks && shown.length === 0 && (
          <p className={`${card} p-5 text-sm text-ink-2`}>
            No framework matches “{query}”. Try a plainer word for the problem, like “cash”, “team” or “prioritise”.
          </p>
        )}
        {frameworks && shown.length > 0 && (
          <ul aria-label="Frameworks" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((f) => (
              <FrameworkCard
                key={f.id}
                framework={f}
                aiIncluded={aiIncluded}
                busy={starting !== null}
                onStart={() => start(f)}
                onPreview={() => setPreview(f)}
              />
            ))}
          </ul>
        )}
      </div>
      {preview && (
        <FrameworkPreview
          framework={preview}
          aiIncluded={aiIncluded}
          starting={starting === preview.tool}
          onClose={() => setPreview(null)}
          onStart={() => start(preview)}
        />
      )}
    </Layout>
  );
}
