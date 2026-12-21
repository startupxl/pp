import { useId, useState } from "react";

/**
 * A number input that lets the person clear and retype without snapping to 0.
 * `keepString`: the stored value is a string (older documents), so changes are
 * reported as strings too.
 * `allowBlank`: clearing the field reports "" (for values that can be left unset).
 * `commitOnBlur`: report the number when the person leaves the field (or presses
 * Enter) instead of on every keystroke, for values that move things around.
 * Stored text that isn't a number ("25k") can't show in the box, so it's written underneath.
 */
export default function NumberField({ value, onChange, label, prefix, suffix, keepString = false, allowBlank = false, commitOnBlur = false, className = "", ...rest }) {
  const [text, setText] = useState(null); // null: show the stored value
  const shown = text ?? (value === undefined || value === null ? "" : String(value));
  const asString = keepString || (!allowBlank && typeof value === "string");
  const shownStored = value === undefined || value === null ? "" : String(value);
  const noteId = useId();
  const unreadable = text === null && typeof value === "string" && value.trim() !== "" && !Number.isFinite(Number(value));
  const report = (v) => {
    if (asString) onChange(v);
    else if (v === "" && allowBlank) onChange("");
    else if (v !== "" && Number.isFinite(Number(v))) onChange(Number(v));
  };
  return (
    <span
      className={`flex items-center gap-1 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-tint)] ${unreadable ? "flex-wrap" : ""} ${className}`}
    >
      {prefix && <span className="mono text-sm text-ink-3">{prefix}</span>}
      <input
        type="number"
        inputMode="decimal"
        aria-label={label}
        value={shown}
        onChange={(e) => {
          const v = e.target.value;
          setText(v);
          if (!commitOnBlur) report(v);
        }}
        onBlur={() => {
          if (commitOnBlur && text !== null && text !== shownStored) report(text);
          setText(null);
        }}
        onKeyDown={(e) => {
          if (commitOnBlur && e.key === "Enter") e.currentTarget.blur();
        }}
        aria-describedby={unreadable ? noteId : undefined}
        className={`mono ${unreadable ? "w-0 flex-1" : "w-full"} min-w-0 border-0 bg-transparent text-right text-sm text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
        {...rest}
      />
      {suffix && <span className="mono shrink-0 whitespace-nowrap text-sm text-ink-3">{suffix}</span>}
      {unreadable && <span id={noteId} className="basis-full break-words text-xs text-ink-2">{`Saved as: ${value.trim()}`}</span>}
    </span>
  );
}
