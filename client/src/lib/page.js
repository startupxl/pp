import { lazy } from "react";

const loaders = [];

/** A page that downloads when it's first opened, or earlier in the background. */
export function page(load) {
  loaders.push(load);
  return lazy(load);
}

/**
 * Fetches the remaining pages one by one, so later ones open at once, work offline, and
 * aren't missed when a new version replaces the files. A failure is left for when it's opened.
 */
export async function prefetchPages() {
  for (const load of loaders) await load().catch(() => {});
}
