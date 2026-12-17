import { useEffect, useState } from "react";
import { api } from "../api";

const FREE = { plan: "free", aiIncluded: false };
let cached = null; // { plan, aiIncluded } once known
let inflight = null;
let generation = 0; // bumped on reset, so a fetch that started before it is ignored
const listeners = new Set();

function fetchPlan() {
  if (!inflight) {
    const gen = generation;
    inflight = api
      .getBillingStatus()
      .then((s) => {
        const value = { plan: s?.plan || "free", aiIncluded: Boolean(s?.aiIncluded) };
        if (gen === generation) cached = value;
        return value;
      })
      .catch(() => FREE) // shown as Free for now, but not remembered: the next page asks again
      .finally(() => {
        if (gen === generation) inflight = null;
      });
  }
  return inflight;
}

/** After a plan change (subscribe, cancel) or a different user signing in: every hook on screen refetches. */
export function resetPlanCache() {
  cached = null;
  inflight = null;
  generation += 1;
  for (const notify of listeners) notify();
}

/** The signed-in user's plan. AI features show only when `aiIncluded` is true. */
export function usePlan() {
  const [value, setValue] = useState(cached);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const notify = () => setVersion((v) => v + 1);
    listeners.add(notify);
    return () => listeners.delete(notify);
  }, []);

  useEffect(() => {
    if (cached) {
      setValue(cached);
      return;
    }
    let live = true;
    fetchPlan().then((v) => live && setValue(v));
    return () => {
      live = false;
    };
  }, [version]);

  return value ? { loading: false, ...value } : { loading: true, ...FREE };
}
