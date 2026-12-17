import { useEffect, useRef } from "react";
import Icon from "./Icon";
import Glyph from "../catalog/Glyph";
import { metaFor, GOAL_BY_KEY } from "../catalog/frameworkMeta";
import { GOOD_LOOKS_LIKE } from "../catalog/goodLooksLike";
import { getFrameworkGuide } from "../frameworkGuides";
import { btn, btnPrimary } from "./ui";

/** Read about a framework before creating anything. */
export default function FrameworkPreview({ framework, onClose, onStart, starting, aiIncluded }) {
  const closeRef = useRef(null);
  const meta = metaFor(framework);
  const guide = getFrameworkGuide(framework.tool);
  const good = GOOD_LOOKS_LIKE[framework.tool];
  const titleId = `preview-${framework.id}`;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Focus moves into the dialog on open and back to the opener on close.
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onCloseRef.current();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, []);

  const section = (label, body) =>
    body ? (
      <div>
        <h3 className="text-sm font-semibold text-ink">{label}</h3>
        <p className="mt-1 text-sm text-ink-2">{body}</p>
      </div>
    ) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[22px] bg-bg p-6 shadow-[var(--shadow-lift)] sm:rounded-[22px]"
      >
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-accent-tint">
            <Glyph kind={meta.glyph} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-xl font-bold tracking-[-0.02em] text-ink">{framework.name}</h2>
            <p className="mono mt-0.5 text-xs text-ink-3">
              {GOAL_BY_KEY[meta.goal]?.label}
              {meta.minutes ? `, ${meta.minutes} min` : ""}, {meta.level}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close preview" className="grid h-9 w-9 place-items-center rounded-lg text-ink-3 hover:bg-bg-soft hover:text-ink">
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          {section("What it is", guide?.whatItIs || framework.description)}
          {section("When to use it", guide?.whenToUse)}
          {section("How to fill it in", guide?.howTo)}
          {good && (
            <div>
              <h3 className="text-sm font-semibold text-ink">What good looks like</h3>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {good.map((line) => (
                  <li key={line} className="flex gap-2 text-sm text-ink-2">
                    <Icon name="check" className="mt-0.5 text-[16px] text-success" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!aiIncluded && (
            <p className="rounded-[10px] bg-bg-soft px-3 py-2 text-[13px] text-ink-2">
              The guide is free. The AI coach for this framework comes with Pro.
            </p>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className={btn} onClick={onClose}>Not now</button>
          <button type="button" className={btnPrimary} onClick={onStart} disabled={starting}>
            {starting ? "Starting…" : "Start this framework"}
          </button>
        </div>
      </div>
    </div>
  );
}
