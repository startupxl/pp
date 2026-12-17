import { useEffect, useState } from "react";
import { api } from "../api";

const FREE = { plan: "free", aiIncluded: false };
let cached = null; // { plan, aiIncluded } once known
let inflight = null;

function fetchPlan() {
  if (!inflight) {
    inflight = api
      .getBillingStatus()
      .then((s) => ({ plan: s?.plan || "free", aiIncluded: Boolean(s?.aiIncluded) }))
      .catch(() => FREE)
      .then((value) => {
        cached = value;
        return value;
      });
  }
  return inflight;
}

/** For tests, and after a plan change (subscribe, cancel). */
export function resetPlanCache() {
  cached = null;
  inflight = null;
}

/** The signed-in user's plan. AI features show only when `aiIncluded` is true. */
export function usePlan() {
  const [value, setValue] = useState(cached);
  useEffect(() => {
    if (cached) return;
    let live = true;
    fetchPlan().then((v) => live && setValue(v));
    return () => {
      live = false;
    };
  }, []);
  return value ? { loading: false, ...value } : { loading: true, ...FREE };
}
