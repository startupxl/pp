import { useState } from "react";
import Sidebar from "./Sidebar";
import BottomBar from "./BottomBar";
import Notices from "./Notices";
import { LegalFooter } from "../LegalLinks";

const KEY = "pp.sidebar";

function storedCollapsed(fallback) {
  try {
    const v = localStorage.getItem(KEY);
    return v ? v === "collapsed" : fallback;
  } catch {
    return fallback;
  }
}

/**
 * The app frame: sidebar on desktop (232 px, or a 64 px rail), bottom bar on
 * phones. `collapsed` is the starting state when the person hasn't chosen one.
 */
export default function AppShell({ collapsed: initial = false, children }) {
  const [collapsed, setCollapsed] = useState(() => storedCollapsed(initial));

  function toggle() {
    setCollapsed((c) => {
      try {
        localStorage.setItem(KEY, c ? "expanded" : "collapsed");
      } catch {
        /* private mode: still works for this page */
      }
      return !c;
    });
  }

  return (
    <div
      className="min-h-screen bg-bg-soft text-ink md:grid print:block"
      style={{ gridTemplateColumns: `${collapsed ? 64 : 232}px minmax(0, 1fr)` }}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-bg focus:px-3 focus:py-2 focus:shadow-[var(--shadow-card)]">
        Skip to content
      </a>
      <Sidebar collapsed={collapsed} onToggle={toggle} />
      <div className="flex min-w-0 flex-col">
        <main id="main" className="flex-1">{children}</main>
        <div className="px-6 pb-24 md:pb-6 print:hidden">
          <LegalFooter />
        </div>
      </div>
      <Notices />
      <BottomBar />
    </div>
  );
}
