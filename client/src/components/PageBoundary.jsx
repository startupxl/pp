import { Component, Suspense, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { btn, btnPrimary } from "./ui";
import { prefetchPages } from "../lib/page";

const PREFETCH_AFTER_MS = 4000; // the first screen comes first

class Boundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prev) {
    if (this.state.failed && prev.path !== this.props.path) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-md p-10">
        <h1 className="text-xl font-bold text-ink">This page didn't open</h1>
        <p className="mt-1 text-ink-2">Check your connection, then reload. There may also be a newer version of the app, and reloading gets it. Your saved work hasn't changed.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => window.location.reload()} className={btnPrimary}>Reload</button>
          <a href="/" className={btn}>Go to Home</a>
        </div>
      </main>
    );
  }
}

/** Around the routes: waits for a page's download, and catches one that fails or breaks. */
export default function PageBoundary({ children }) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (navigator.connection?.saveData || import.meta.env.DEV) return;
    const t = setTimeout(prefetchPages, PREFETCH_AFTER_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <Boundary path={pathname}>
      <Suspense fallback={<p role="status" className="p-10 text-sm text-ink-2">Loading…</p>}>{children}</Suspense>
    </Boundary>
  );
}
