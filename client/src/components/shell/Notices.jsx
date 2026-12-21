import { useEffect, useState } from "react";
import Icon from "../Icon";
import { useOnline } from "../../hooks/useOnline";
import { useFocusLater } from "../../hooks/useFocusLater";
import { clearUndo, useUndoOffer } from "../../lib/undo";

const UNDO_MS = 20000;
const BACK_MS = 5000;
const bar = "pointer-events-auto flex max-w-full items-center gap-3 rounded-[12px] bg-ink px-4 py-2.5 text-sm text-white shadow-[var(--shadow-lift)]";

/** "Remove Rent" was the button; "Removed Rent." is what happened. */
const happened = (label) => `${label.replace(/^(Remove|Delete)/, "$1d")}.`;

/** Offline and undo messages, above the page at the bottom. The live regions stay mounted so changes are read out. */
export default function Notices() {
  const online = useOnline();
  const [back, setBack] = useState(false);
  const offer = useUndoOffer();
  const [held, setHeld] = useState(false); // pointer or focus is on the offer
  const focusLater = useFocusLater();

  useEffect(() => {
    if (!online) return () => setBack(true);
  }, [online]);
  useEffect(() => {
    if (!online || !back) return;
    const t = setTimeout(() => setBack(false), BACK_MS);
    return () => clearTimeout(t);
  }, [online, back]);

  useEffect(() => setHeld(false), [offer]);
  useEffect(() => {
    if (!offer || held) return;
    const t = setTimeout(clearUndo, UNDO_MS);
    return () => clearTimeout(t);
  }, [offer, held]);

  const status = !online ? "You're offline. Keep this page open, and what you change here will save when you're back online." : back ? "You're back online." : "";
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-2 px-4 md:bottom-5 print:hidden">
      <div aria-live="polite" className={status ? bar : ""}>
        {status && (
          <>
            <Icon name={online ? "check_circle" : "cloud_off"} className="text-[18px]" />
            <p>{status}</p>
          </>
        )}
      </div>
      <div className={offer ? bar : ""} onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
        <p aria-live="polite" className="min-w-0 break-words">{offer ? happened(offer.label) : ""}</p>
        {offer && (
          <>
            <button
              type="button"
              onClick={() => {
                focusLater(offer.label);
                offer.undo();
              }}
              className="rounded-md px-2 py-1 font-semibold underline underline-offset-2 hover:bg-white/15 focus-visible:outline-white"
            >
              Undo
            </button>
            <button type="button" aria-label="Dismiss" onClick={clearUndo} className="grid h-7 w-7 flex-none place-items-center rounded-md hover:bg-white/15 focus-visible:outline-white">
              <Icon name="close" className="text-[17px]" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
