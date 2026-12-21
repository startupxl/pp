import { useEffect, useRef } from "react";

/**
 * Keeps keyboard focus on a control whose row moves to another part of the page.
 * Call the returned function with the control's id just before the change.
 */
export function useKeepFocus() {
  const pending = useRef(null);
  useEffect(() => {
    if (!pending.current) return;
    document.getElementById(pending.current)?.focus();
    pending.current = null;
  });
  return (id) => {
    pending.current = id;
  };
}
