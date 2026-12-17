import { Link } from "react-router-dom";
import Layout from "../Layout";
import { getFrameworkGuide } from "../../frameworkGuides";
import { btn } from "../ui";

/** Shown while a framework document loads, or when it can't be opened. */
export function FramePlaceholder({ tool, loading }) {
  const name = getFrameworkGuide(tool)?.name || "document";
  return (
    <Layout collapsed>
      <div className="p-10" aria-live="polite">
        {loading ? (
          <p className="text-ink-2">Opening your {name}…</p>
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
