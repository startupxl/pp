import { useSyncExternalStore } from "react";

// The one removal that can be undone right now. useFrameworkDoc offers it, Notices shows it.
let offer = null;
const listeners = new Set();
const set = (next) => {
  if (next === offer) return;
  offer = next;
  listeners.forEach((l) => l());
};
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const current = () => offer;
export const clearUndo = () => set(null);
export const useUndoOffer = () => useSyncExternalStore(subscribe, current);

// The remove button being pressed right now, so the change it makes can be told apart from
// any other edit. Every row's cross is named "Remove …" or "Delete …" (removeLabels.test.jsx).
let removal = null;
document.addEventListener(
  "click",
  (e) => {
    const label = e.target.closest?.("button[aria-label]")?.getAttribute("aria-label") || "";
    removal = null;
    if (!/^(Remove|Delete) /.test(label) || /^Remove a vote /.test(label)) return;
    const mine = { label };
    removal = mine;
    setTimeout(() => {
      if (removal === mine) removal = null;
    });
  },
  true
);

/** Call on every change, with a function that puts back what was there before it. */
export function noteChange(putBack) {
  if (!removal) clearUndo(); // a later edit: undoing the removal now would throw it away
  else if (offer?.removal !== removal) set({ removal, label: removal.label, undo: putBack });
}
