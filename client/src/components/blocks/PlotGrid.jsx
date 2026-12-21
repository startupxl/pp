import { useRef } from "react";
import { num } from "../../lib/num";

const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

/**
 * Items placed on two 0–100 axes (x right, y up), with labelled cells behind.
 * Drag with a mouse or finger, or focus an item and use the arrow keys
 * (5 a press, 20 with Shift). `onMove(index, {x, y})`.
 */
export default function PlotGrid({ label, items, itemLabel, onMove, xLabel, yLabel, cells = 2, cellLabels = [], itemSize, itemClass, className = "" }) {
  const areaRef = useRef(null);
  const drag = useRef(null);

  function posFromEvent(e) {
    const r = areaRef.current.getBoundingClientRect();
    return { x: clamp(((e.clientX - r.left) / r.width) * 100), y: clamp(100 - ((e.clientY - r.top) / r.height) * 100) };
  }

  function onKeyDown(e, index, item) {
    const step = e.shiftKey ? 20 : 5;
    const d = { ArrowRight: [step, 0], ArrowLeft: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!d) return;
    e.preventDefault();
    onMove(index, { x: clamp(num(item.x) + d[0]), y: clamp(num(item.y) + d[1]) });
  }

  return (
    <figure className={`flex gap-2 ${className}`} aria-label={label}>
      <span className="flex items-center text-xs text-ink-3 [writing-mode:vertical-rl] rotate-180">{yLabel} →</span>
      <div className="min-w-0 flex-1">
        <div
          ref={areaRef}
          className="relative aspect-square w-full touch-none overflow-hidden rounded-[16px] border border-line bg-bg sm:aspect-[4/3]"
          onPointerMove={(e) => drag.current !== null && onMove(drag.current, posFromEvent(e))}
          onPointerUp={() => (drag.current = null)}
          onPointerLeave={() => (drag.current = null)}
        >
          <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${cells}, 1fr)`, gridTemplateRows: `repeat(${cells}, 1fr)` }} aria-hidden="true">
            {Array.from({ length: cells * cells }, (_, i) => (
              <div key={i} className="border-b border-r border-line/70 p-2 text-[11px] font-medium text-ink-3">
                {cellLabels[i]}
              </div>
            ))}
          </div>
          {items.map((item, index) => {
            const size = itemSize ? itemSize(item) : 14;
            return (
              <button
                key={index}
                type="button"
                aria-label={`${itemLabel(item)}: ${xLabel} ${Math.round(item.x || 0)}, ${yLabel} ${Math.round(item.y || 0)}`}
                onPointerDown={(e) => {
                  drag.current = index;
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                }}
                onPointerUp={() => (drag.current = null)}
                onKeyDown={(e) => onKeyDown(e, index, item)}
                className={`group absolute -translate-x-1/2 translate-y-1/2 cursor-grab rounded-full border-2 border-bg bg-accent shadow-[var(--shadow-card)] focus-visible:ring-2 focus-visible:ring-accent ${itemClass ? itemClass(item) : ""}`}
                style={{ left: `${item.x || 0}%`, bottom: `${item.y || 0}%`, width: size, height: size }}
              >
                <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded bg-bg/90 px-1 text-[11px] font-medium text-ink">
                  {itemLabel(item)}
                </span>
              </button>
            );
          })}
        </div>
        <figcaption className="mt-1 text-right text-xs text-ink-3">{xLabel} →</figcaption>
      </div>
    </figure>
  );
}
