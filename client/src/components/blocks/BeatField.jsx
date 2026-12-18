import { useId } from "react";
import { card } from "../ui";

/** One lettered part of a story framework (S, T, A, R…): label, hint and a textarea named by the label. */
export default function BeatField({ letter, label, hint, value, onChange, rows = 3, placeholder, className = "" }) {
  const id = useId();
  return (
    <div className={`${card} flex flex-col gap-2 p-4 ${className}`}>
      <div className="flex items-start gap-3">
        {letter && (
          <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-accent-tint text-sm font-extrabold text-accent">
            {letter}
          </span>
        )}
        <div className="min-w-0">
          <label htmlFor={id} className="block text-[15px] font-bold text-ink">
            {label}
          </label>
          {hint && <p className="text-[13px] text-ink-3">{hint}</p>}
        </div>
      </div>
      <textarea
        id={id}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full resize-y rounded-[10px] border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-accent focus:outline-none"
      />
    </div>
  );
}
