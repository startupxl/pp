import { useState } from "react";
import Icon from "../Icon";
import LineField from "./LineField";
import { btn, btnSm } from "../ui";

const input = "min-w-0 flex-1 rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

/** A checklist you can tick, rename, remove from and add to. Edits by position and keeps every other field. */
export default function CheckItems({ label, items, onChange, nameKey = "label", hintKey, idPrefix = "c", placeholder, className = "" }) {
  const [draft, setDraft] = useState("");
  const list = Array.isArray(items) ? items : [];
  const setAt = (i, patch) => onChange(list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {list.length > 0 && (
        <ul aria-label={label} className="flex flex-col divide-y divide-line rounded-[10px] border border-line">
          {list.map((item, i) => {
            const text = String(item?.[nameKey] ?? "");
            return (
              <li key={i} className="flex items-start gap-2 px-3 py-1.5">
                <input
                  type="checkbox"
                  aria-label={text.trim() || `${label} ${i + 1}`}
                  checked={Boolean(item?.done)}
                  onChange={() => setAt(i, { done: !item?.done })}
                  className="mt-3 h-4 w-4 shrink-0 accent-[var(--color-accent)]"
                />
                <div className="min-w-0 flex-1">
                  <LineField
                    label={`${label} ${i + 1}`}
                    value={text}
                    onChange={(v) => setAt(i, { [nameKey]: v })}
                    className={`w-full border-transparent bg-transparent px-1.5 hover:border-line ${item?.done ? "text-ink-3 line-through" : ""}`}
                  />
                  {hintKey && item?.[hintKey] ? <p className="px-1.5 pb-1 text-[13px] text-ink-3">{String(item[hintKey])}</p> : null}
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${label} ${i + 1}`}
                  onClick={() => onChange(list.filter((_, j) => j !== i))}
                  className="mt-0.5 grid h-9 w-8 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
                >
                  <Icon name="close" className="text-[16px]" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const text = draft.trim();
          if (!text) return;
          onChange([...list, { id: `${idPrefix}${Date.now()}`, [nameKey]: text, done: false }]);
          setDraft("");
        }}
        className="flex gap-1.5"
      >
        <input aria-label={`New ${label.toLowerCase()}`} value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} className={input} />
        <button type="submit" aria-label={`Add to ${label}`} className={`${btn} ${btnSm} shrink-0`}>
          <Icon name="add" className="text-[16px]" /> Add
        </button>
      </form>
    </div>
  );
}
