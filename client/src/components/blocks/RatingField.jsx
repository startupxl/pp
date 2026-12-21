import { useId, useRef } from "react";
import Icon from "../Icon";

/**
 * A 1–5 rating as a radio group: click a star, or use the arrow keys.
 * Stored text that isn't a number ("high") can't show as stars, so it's written beside them.
 */
export default function RatingField({ label, value, onChange, max = 5, className = "" }) {
  const current = Math.round(Number(value) || 0);
  const refs = useRef([]);
  const noteId = useId();
  const unreadable = typeof value === "string" && value.trim() !== "" && !Number.isFinite(Number(value));
  const go = (n) => {
    onChange(n);
    refs.current[n - 1]?.focus();
  };
  const move = (e, n) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      go(Math.min(max, n + 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      go(Math.max(1, n - 1));
    }
  };
  return (
    <span role="radiogroup" aria-label={label} aria-describedby={unreadable ? noteId : undefined} className={`inline-flex items-center gap-0.5 ${unreadable ? "flex-wrap" : ""} ${className}`}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
        const on = n <= current;
        const checked = n === current;
        return (
          <button
            key={n}
            ref={(el) => (refs.current[n - 1] = el)}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${n} of ${max}`}
            tabIndex={checked || (current < 1 && n === 1) ? 0 : -1}
            onClick={() => onChange(n)}
            onKeyDown={(e) => move(e, current < 1 ? 0 : current)}
            className="rounded-md p-0.5 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Icon name="star" filled={on} className={`text-[20px] ${on ? "text-accent" : "text-line-2"}`} />
          </button>
        );
      })}
      {unreadable && <span id={noteId} className="ml-1 break-words text-xs text-ink-2">{`Saved as: ${value.trim()}`}</span>}
    </span>
  );
}
