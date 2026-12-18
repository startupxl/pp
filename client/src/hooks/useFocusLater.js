import { useEffect, useRef } from "react";

/**
 * Keeps keyboard focus on a control that moves to another list.
 * Call focusLater(label or predicate) before the update; after the next
 * render, the first control whose aria-label matches gets focus.
 */
export function useFocusLater() {
  const pending = useRef(null);
  useEffect(() => {
    const want = pending.current;
    if (!want) return;
    const match = typeof want === "function" ? want : (l) => l === want;
    const el = [...document.querySelectorAll("[aria-label]")].find((e) => match(e.getAttribute("aria-label") || ""));
    if (el) {
      el.focus();
      pending.current = null;
    }
  });
  return (want) => {
    pending.current = want;
  };
}
