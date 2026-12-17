import { useEffect } from "react";
import Icon from "../Icon";
import { btn, btnSm } from "../ui";

/**
 * Wraps the work area. When active it fills the screen, read-only (inert),
 * with the title on top; Escape or Exit closes it. The work area is rendered
 * once either way, so pages keep their state.
 */
export default function PresentMode({ active, title, onExit, children }) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e) => e.key === "Escape" && onExit();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, onExit]);

  if (!active) return children;
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex flex-col bg-bg">
      <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-3">
        <h2 className="truncate text-xl font-bold tracking-[-0.02em] text-ink">{title}</h2>
        <button type="button" className={`${btn} ${btnSm}`} onClick={onExit}>
          <Icon name="close" className="text-[18px]" />
          Exit
        </button>
      </div>
      <div inert className="relative flex-1 overflow-auto">{children}</div>
    </div>
  );
}
