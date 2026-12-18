import { useEffect, useState } from "react";
import Icon from "../Icon";
import { btnGhost, btnSm, card } from "../ui";

/** The assembled story, read-only, with a Copy button once there is something to copy. */
export default function StoryPreview({ label, text, empty, copyLabel = "Copy", className = "" }) {
  const [copied, setCopied] = useState(false);
  const has = String(text ?? "").trim().length > 0;
  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <section aria-label={label} className={`${card} bg-bg-soft p-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-bold text-ink">{label}</h3>
        {has && (
          <button
            type="button"
            className={`${btnGhost} ${btnSm}`}
            onClick={() => Promise.resolve(navigator.clipboard?.writeText(text)).then(() => setCopied(true)).catch(() => {})}
          >
            <Icon name={copied ? "check" : "content_copy"} className="text-[16px]" />
            {copied ? "Copied" : copyLabel}
          </button>
        )}
      </div>
      <p className={`mt-2 whitespace-pre-line text-sm leading-relaxed ${has ? "text-ink" : "text-ink-3"}`}>{has ? text : empty}</p>
    </section>
  );
}
