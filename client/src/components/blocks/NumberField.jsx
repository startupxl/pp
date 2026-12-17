import { useState } from "react";

/**
 * A number input that lets the person clear and retype without snapping to 0.
 * `keepString`: the stored value is a string (older documents), so changes are
 * reported as strings too.
 */
export default function NumberField({ value, onChange, label, prefix, suffix, keepString = false, className = "", ...rest }) {
  const [text, setText] = useState(null); // null: show the stored value
  const shown = text ?? (value === undefined || value === null ? "" : String(value));
  const asString = keepString || typeof value === "string";
  return (
    <span
      className={`flex items-center gap-1 rounded-[10px] border border-line-2 bg-bg px-2.5 py-1.5 focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-tint)] ${className}`}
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
          if (asString) onChange(v);
          else if (v !== "" && Number.isFinite(Number(v))) onChange(Number(v));
        }}
        onBlur={() => setText(null)}
        className="mono w-full min-w-0 border-0 bg-transparent text-right text-sm text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        {...rest}
      />
      {suffix && <span className="mono text-sm text-ink-3">{suffix}</span>}
    </span>
  );
}
