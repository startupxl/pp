import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import { btn, btnSm } from "../ui";

/** items: [{ label, icon?, onSelect }] */
export default function ExportMenu({ items = [] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button type="button" className={`${btn} ${btnSm}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="ios_share" className="text-[18px]" />
        Export
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-[10px] border border-line bg-bg py-1 shadow-[var(--shadow-card)]">
          {items.map((item) => (
            <button
              key={item.label}
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-bg-soft"
            >
              <Icon name={item.icon || "description"} className="text-[18px] text-ink-3" />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
