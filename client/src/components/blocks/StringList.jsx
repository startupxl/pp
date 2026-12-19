import { useState } from "react";
import Icon from "../Icon";
import LineField from "./LineField";
import EmptyHint from "./EmptyHint";
import { btn, btnSm } from "../ui";
import { notes } from "../../lib/text";

const input = "min-w-0 flex-1 rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none";

/** A list of short notes (plain strings), edited and removed by position. */
export default function StringList({ label, items, onChange, placeholder, addLabel = "Add", empty, className = "" }) {
  const [draft, setDraft] = useState("");
  const list = notes(items); // a note stored as plain text shows as the first item
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {list.length === 0 ? (
        empty ? <EmptyHint>{empty}</EmptyHint> : null
      ) : (
        <ul aria-label={label} className="flex flex-col gap-1.5">
          {list.map((item, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <LineField
                label={`${label} ${i + 1}`}
                value={String(item ?? "")}
                onChange={(text) => onChange(list.map((x, j) => (j === i ? text : x)))}
                className="w-0 flex-1"
              />
              <button
                type="button"
                aria-label={`Remove ${label} ${i + 1}`}
                onClick={() => onChange(list.filter((_, j) => j !== i))}
                className="grid h-9 w-8 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-bg-soft hover:text-flag"
              >
                <Icon name="close" className="text-[16px]" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const text = draft.trim();
          if (!text) return;
          onChange([...list, text]);
          setDraft("");
        }}
        className="flex gap-1.5"
      >
        <input aria-label={`New ${label.toLowerCase()}`} value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} className={input} />
        <button type="submit" aria-label={`Add to ${label}`} className={`${btn} ${btnSm} shrink-0`}>
          <Icon name="add" className="text-[16px]" /> {addLabel}
        </button>
      </form>
    </div>
  );
}
