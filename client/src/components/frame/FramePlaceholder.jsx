import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../Icon";
import Layout from "../Layout";
import { getFrameworkGuide } from "../../frameworkGuides";
import { btn, btnPrimary } from "../ui";

const shape = "rounded-[12px] bg-line";

/** The page's rough shape: top bar, two answer cards, two panels. Quick loads never see it. */
function Skeleton() {
  return (
    <div data-skeleton aria-hidden="true" className="animate-[skeleton-in_200ms_300ms_backwards]">
      <div className="flex items-center gap-3 border-b border-line bg-bg px-5 py-3">
        <span className={`${shape} h-5 w-28`} />
        <span className={`${shape} h-7 w-56 max-w-[40%]`} />
        <span className={`${shape} ml-auto h-8 w-24`} />
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:p-5">
        <span className={`${shape} h-32`} />
        <span className={`${shape} h-32`} />
        <span className={`${shape} h-72`} />
        <span className={`${shape} h-72`} />
      </div>
    </div>
  );
}

/**
 * Shown while a framework document loads, or when it can't be opened. Only a 404
 * means the document is gone; anything else (offline, a server problem) can be tried again.
 */
export function FramePlaceholder({ tool, loading, error, onRetry }) {
  const [retried, setRetried] = useState(false);
  const name = getFrameworkGuide(tool)?.name || "document";
  const canRetry = Boolean(error) && error.status !== 404;
  return (
    <Layout collapsed>
      {loading && <Skeleton />}
      <div className={loading ? "" : "p-10"} aria-live="polite">
        {loading ? (
          <p className="sr-only">Opening your {name}…</p>
        ) : canRetry ? (
          <div className="max-w-md">
            <h1 className="text-xl font-bold text-ink">This document didn't load</h1>
            <p className="mt-1 text-ink-2">Check your connection, then try again. If it keeps happening, the problem is on our side. Your saved work hasn't changed.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {/* After a retry that fails too, keep keyboard focus here. */}
              <button type="button" autoFocus={retried} onClick={() => { setRetried(true); onRetry?.(); }} className={btnPrimary}>
                <Icon name="refresh" className="text-[18px]" /> Try again
              </button>
              <Link to="/work" className={btn}>Go to My work</Link>
            </div>
          </div>
        ) : (
          <div className="max-w-md">
            <h1 className="text-xl font-bold text-ink">This document can't be opened</h1>
            <p className="mt-1 text-ink-2">It may have been deleted, or it belongs to another account.</p>
            <Link to="/work" className={`${btn} mt-4`}>Go to My work</Link>
          </div>
        )}
      </div>
    </Layout>
  );
}
