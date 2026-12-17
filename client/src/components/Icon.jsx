import { useLayoutEffect, useRef, useState } from "react";

const CONTROL = "button, a, [role='button'], [role='tab'], [role='menuitem']";

/**
 * A Material Symbols icon. Decorative by default (hidden from screen readers, so
 * its ligature text never leaks into a label). When it is the only content of a
 * control that has no label of its own, it names the control instead
 * ("delete_forever" → "delete forever"), which older pages rely on.
 */
export default function Icon({ name, className = "", filled = false, style }) {
  const ref = useRef(null);
  const [alone, setAlone] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    const control = el?.closest(CONTROL);
    const unlabelled = control && !control.hasAttribute("aria-label") && !control.hasAttribute("aria-labelledby");
    const onlyContent = unlabelled && control.textContent.trim() === el.textContent.trim();
    setAlone(Boolean(onlyContent));
  }, [name]);

  return (
    <span
      ref={ref}
      {...(alone ? { role: "img", "aria-label": String(name).replace(/_/g, " ") } : { "aria-hidden": "true" })}
      className={`material-symbols-outlined select-none ${className}`}
      style={{
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}`,
        ...style,
      }}
    >
      {name}
    </span>
  );
}
