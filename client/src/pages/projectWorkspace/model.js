import { num } from "../../lib/num";

// The Gantt's rules, unchanged from the original page. `today` is passed in so
// nothing here reads the clock.
export const PX_PER_DAY = 24;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function toDate(str, today = new Date()) {
  // A year before 1900 is a half-typed year (the date input reports 0002, 0020, 0202 as you type).
  const d = new Date(`${str}T00:00:00`);
  return Number.isNaN(d.getTime()) || d.getFullYear() < 1900 ? new Date(today) : d;
}

export function diffDays(a, b) {
  return Math.round((b.getTime() - a.getTime()) / MS_PER_DAY);
}

const endOf = (t, today) => {
  const e = toDate(t.start, today);
  e.setDate(e.getDate() + num(t.duration));
  return e;
};

export function computeTimeline(input, today = new Date()) {
  const tasks = Array.isArray(input) ? input : [];
  if (tasks.length === 0) return { tasks: [], rangeStart: new Date(today), totalDays: 30 };
  const starts = tasks.map((t) => toDate(t.start, today));
  const ends = tasks.map((t) => endOf(t, today));
  const rangeStart = new Date(Math.min(...starts.map((d) => d.getTime())));
  const rangeEndRaw = new Date(Math.max(...ends.map((d) => d.getTime())));
  const totalDays = Math.max(14, diffDays(rangeStart, rangeEndRaw) + 3);
  const positioned = tasks.map((t, index) => ({
    ...t,
    index,
    left: diffDays(rangeStart, toDate(t.start, today)) * PX_PER_DAY,
    width: Math.max(t.milestone ? 0 : 8, num(t.duration) * PX_PER_DAY),
  }));
  return { tasks: positioned, rangeStart, totalDays };
}

/** The latest start + duration, or null with no tasks. */
export function finishDate(input, today = new Date()) {
  const tasks = Array.isArray(input) ? input : [];
  if (!tasks.length) return null;
  return new Date(Math.max(...tasks.map((t) => endOf(t, today).getTime())));
}

export function averageProgress(input) {
  const tasks = Array.isArray(input) ? input : [];
  return tasks.length ? Math.round(tasks.reduce((s, t) => s + num(t.progress), 0) / tasks.length) : 0;
}

export const formatDate = (d, opts = { day: "numeric", month: "short", year: "numeric" }) => d.toLocaleDateString(undefined, opts);
