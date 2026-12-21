import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../Icon";
import Layout from "../Layout";
import { getFrameworkGuide } from "../../frameworkGuides";
import { btn, btnPrimary } from "../ui";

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
      <div className="p-10" aria-live="polite">
        {loading ? (
          <p className="text-ink-2">Opening your {name}…</p>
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
