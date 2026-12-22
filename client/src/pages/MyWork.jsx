import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import Icon from "../components/Icon";
import Glyph from "../catalog/Glyph";
import { api } from "../api";
import { loadAllWork, frameworkName, toolOf } from "../catalog/work";
import { routeFor } from "../catalog/routes";
import { FRAMEWORK_META } from "../catalog/frameworkMeta";
import { timeAgo } from "../catalog/time";
import { btn, btnGhost, card, page } from "../components/ui";

const SORTS = {
  recent: { label: "Last edited", fn: (a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")) },
  az: { label: "Name", fn: (a, b) => (a.title || "").localeCompare(b.title || "") },
};

const keyOf = (item) => `${item.kind}-${item.id}`;

function RenameField({ initial, onSave, onCancel }) {
  const [value, setValue] = useState(initial);
  const ref = useRef(null);
  useEffect(() => ref.current?.select(), []);
  return (
    <input
      ref={ref}
      value={value}
      maxLength={255}
      aria-label="New name"
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onSave(value);
        if (e.key === "Escape") onCancel();
      }}
      onBlur={() => onSave(value)}
      className="w-full rounded-lg border border-accent px-2 py-1 text-[15px] font-semibold text-ink shadow-[0_0_0_3px_var(--color-accent-tint)]"
    />
  );
}

function ConfirmDelete({ item, onCancel, onConfirm, busy }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);
  const title = `Delete “${item.title || "Untitled"}”?`;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/30 p-4">
      <div role="alertdialog" aria-modal="true" aria-labelledby="del-title" aria-describedby="del-body" className="w-full max-w-sm rounded-[22px] bg-bg p-6 shadow-[var(--shadow-lift)]">
        <h2 id="del-title" className="text-lg font-bold text-ink">{title}</h2>
        <p id="del-body" className="mt-1.5 text-sm text-ink-2">This removes the {frameworkName(item)} and everything in it. It can't be undone.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button ref={cancelRef} type="button" className={btn} onClick={onCancel}>Cancel</button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex items-center rounded-[10px] border border-flag bg-flag px-3.5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MyWork() {
  const [items, setItems] = useState(null);
  const [query, setQuery] = useState("");
  const [framework, setFramework] = useState("");
  const [sort, setSort] = useState("recent");
  const [renaming, setRenaming] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadAllWork().then(setItems);
  }, []);

  const frameworkNames = useMemo(() => [...new Set((items || []).map(frameworkName))].sort(), [items]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items || [])
      .filter((i) => !q || (i.title || "").toLowerCase().includes(q))
      .filter((i) => !framework || frameworkName(i) === framework)
      .sort(SORTS[sort].fn);
  }, [items, query, framework, sort]);

  async function rename(item, value) {
    const title = value.trim();
    setRenaming(null);
    if (!title || title === item.title) return;
    setError("");
    try {
      if (item.kind === "session") await api.updateSession(item.id, { title });
      else await api.updateDocument(item.id, { title });
      setItems((list) => list.map((i) => (keyOf(i) === keyOf(item) ? { ...i, title } : i)));
    } catch {
      setError(`Couldn't rename “${item.title}”. Check your connection and try again.`);
    }
  }

  async function remove(item) {
    setBusy(true);
    setError("");
    try {
      if (item.kind === "session") await api.deleteSession(item.id);
      else await api.deleteDocument(item.id);
      setItems((list) => list.filter((i) => keyOf(i) !== keyOf(item)));
      setDeleting(null);
    } catch {
      setError(`Couldn't delete “${item.title}”. Check your connection and try again.`);
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }

  const select = "rounded-[10px] border border-line-2 bg-bg px-2.5 py-2 text-sm text-ink";

  return (
    <Layout>
      <div className={page}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-[28px] font-extrabold tracking-[-0.03em] text-ink">My work</h1>
            {items && <p className="text-ink-2">{items.length === 1 ? "1 item" : `${items.length} items`}</p>}
          </div>
          <Link to="/library" className={btn}><Icon name="add" className="text-[18px]" />New from the library</Link>
        </div>

        {items && items.length === 0 && (
          <div className={`${card} p-8 text-center`}>
            <p className="text-ink">Nothing here yet. Start from Home or the Library.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Link to="/" className={btn}>Go to Home</Link>
              <Link to="/library" className={btn}>Open the library</Link>
            </div>
          </div>
        )}

        {items && items.length > 0 && (
          <>
            <div className="mb-4 flex flex-wrap gap-2">
              <div className="relative min-w-[220px] flex-1">
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-ink-3" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search your work"
                  placeholder="Search by title"
                  className="w-full rounded-[10px] border border-line-2 bg-bg py-2 pl-10 pr-3 text-sm text-ink placeholder:text-ink-3"
                />
              </div>
              <select aria-label="Framework" value={framework} onChange={(e) => setFramework(e.target.value)} className={select}>
                <option value="">All frameworks</option>
                {frameworkNames.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className={select}>
                {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
              </select>
            </div>

            {error && <p role="alert" className="mb-3 rounded-[10px] bg-flag-tint px-3 py-2 text-sm text-flag">{error}</p>}

            {shown.length === 0 ? (
              <p className={`${card} p-5 text-sm text-ink-2`}>Nothing matches. Clear the search or pick “All frameworks”.</p>
            ) : (
              <ul aria-label="Your work" className={`${card} divide-y divide-line`}>
                {shown.map((item) => (
                  <li key={keyOf(item)} className="flex items-center gap-3 px-4 py-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-accent-tint">
                      <Glyph kind={FRAMEWORK_META[toolOf(item)]?.glyph} size={26} />
                    </span>
                    <div className="min-w-0 flex-1">
                      {renaming === keyOf(item) ? (
                        <RenameField initial={item.title || ""} onSave={(v) => rename(item, v)} onCancel={() => setRenaming(null)} />
                      ) : (
                        <Link to={routeFor(item)} className="block truncate text-[15px] font-semibold text-ink hover:text-accent">
                          {item.title || "Untitled"}
                        </Link>
                      )}
                      <p className="truncate text-xs text-ink-3">
                        {frameworkName(item)} <span className="mono">, edited {timeAgo(item.updatedAt).toLowerCase()}</span>
                      </p>
                    </div>
                    <button type="button" className={btnGhost} aria-label={`Rename ${item.title || "Untitled"}`} onClick={() => setRenaming(keyOf(item))}>
                      <Icon name="edit" className="text-[18px]" />
                    </button>
                    <button type="button" className={btnGhost} aria-label={`Delete ${item.title || "Untitled"}`} onClick={() => setDeleting(item)}>
                      <Icon name="delete" className="text-[18px]" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      {deleting && <ConfirmDelete item={deleting} busy={busy} onCancel={() => setDeleting(null)} onConfirm={() => remove(deleting)} />}
    </Layout>
  );
}
