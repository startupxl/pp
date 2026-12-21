import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { clearUndo, noteChange } from "../lib/undo";

const SAVE_DELAY_MS = 500;
// Session fields that aren't the user's working data (never sent back on save).
const SESSION_META = ["id", "title", "userId", "createdAt", "updatedAt", "analysis"];

const SOURCES = {
  document: {
    load: (id) => api.getDocument(id),
    save: (id, patch) => api.updateDocument(id, patch),
    dataOf: (doc) => doc.data ?? {},
    dataPatch: (data) => ({ data }),
  },
  session: {
    load: (id) => api.getSession(id),
    save: (id, patch) => api.updateSession(id, patch),
    dataOf: (session) =>
      Object.fromEntries(Object.entries(session).filter(([k]) => !SESSION_META.includes(k))),
    dataPatch: (data) => ({ ...data }),
  },
};

/**
 * Loads one framework document (or SWOT session), keeps its data and title in
 * state, and autosaves edits 500 ms after the last change.
 *
 * - Opening a document never saves. `defaults` fill missing fields in memory only.
 * - `update(next)` takes new data or `(prev) => next`; the save always sends the latest data.
 * - `rename(title)` saves at once. `retry()` resends whatever failed.
 * - `reload()` tries a failed load again (`error` says why it failed; `notFound` only for a 404).
 * - A save still waiting when the page closes is sent straight away, and failed ones go out when the connection is back.
 * - Removing a row offers Undo until the next edit (lib/undo.js).
 */
export function useFrameworkDoc({ source = "document", id, defaults } = {}) {
  const src = SOURCES[source];
  const [state, setState] = useState({ loading: true, notFound: false, error: null, doc: null });
  const [data, setData] = useState(null);
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState("saved");
  const [attempt, setAttempt] = useState(0); // goes up on reload()

  const dataRef = useRef(null);
  const titleRef = useRef("");
  const pendingRef = useRef(null);
  const timerRef = useRef(null);
  const inFlightRef = useRef(0);
  const idRef = useRef(id); // the document on screen; saves for an earlier one never touch its state
  const defaultsRef = useRef(defaults);
  defaultsRef.current = defaults;

  useEffect(() => {
    let cancelled = false;
    if (idRef.current !== id) {
      // Same page, different document: start clean (the old one's waiting save was sent on the way out).
      idRef.current = id;
      pendingRef.current = null;
      inFlightRef.current = 0;
      setSaveState("saved");
    }
    setState({ loading: true, notFound: false, error: null, doc: null });
    src
      .load(id)
      .then((doc) => {
        if (cancelled) return;
        const stored = src.dataOf(doc);
        const initial = defaultsRef.current ? defaultsRef.current(stored) : stored;
        dataRef.current = initial;
        titleRef.current = doc.title || "";
        setData(initial);
        setTitle(doc.title || "");
        setState({ loading: false, notFound: false, error: null, doc });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({ loading: false, notFound: err?.status === 404, error: err, doc: null });
      });
    return () => {
      cancelled = true;
    };
  }, [src, id, attempt]);

  const flush = useCallback(async () => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    const patch = pendingRef.current;
    if (!patch) return;
    pendingRef.current = null;
    inFlightRef.current += 1;
    setSaveState("saving");
    const stillShowing = () => idRef.current === id;
    try {
      const saved = await src.save(id, patch);
      if (!stillShowing()) return;
      if (saved) setState((s) => ({ ...s, doc: { ...s.doc, ...saved } }));
      inFlightRef.current -= 1;
      if (!pendingRef.current && inFlightRef.current === 0) setSaveState("saved");
    } catch {
      if (!stillShowing()) return; // the edit was for a document no longer on screen
      inFlightRef.current -= 1;
      // Keep the failed changes, merged under anything newer, for retry().
      pendingRef.current = { ...patch, ...(pendingRef.current || {}) };
      setSaveState("error");
    }
  }, [src, id]);

  const update = useCallback(
    (next) => {
      const before = dataRef.current;
      const nextData = typeof next === "function" ? next(before) : next;
      noteChange(() => update(before));
      dataRef.current = nextData;
      setData(nextData);
      pendingRef.current = { ...(pendingRef.current || {}), ...src.dataPatch(nextData) };
      setSaveState("saving");
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [src, flush]
  );

  const rename = useCallback(
    async (nextTitle) => {
      const clean = String(nextTitle ?? "").trim();
      if (!clean || clean === titleRef.current) return;
      titleRef.current = clean;
      setTitle(clean);
      pendingRef.current = { ...(pendingRef.current || {}), title: clean };
      await flush();
    },
    [flush]
  );

  const retry = useCallback(() => flush(), [flush]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  // Send a waiting save when the page closes.
  useEffect(
    () => () => {
      clearUndo();
      if (timerRef.current) flush();
    },
    [flush]
  );

  useEffect(() => {
    const onLeave = (e) => {
      if (!pendingRef.current && !inFlightRef.current) return;
      flush();
      e.preventDefault(); // the browser asks before the change is lost
    };
    window.addEventListener("online", flush);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("online", flush);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, [flush]);

  return {
    loading: state.loading,
    notFound: state.notFound,
    error: state.error,
    doc: state.doc,
    data,
    title,
    saveState,
    update,
    rename,
    retry,
    reload,
  };
}
