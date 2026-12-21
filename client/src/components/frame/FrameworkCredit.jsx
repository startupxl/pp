import { Fragment } from "react";
import { CREDITS } from "../../catalog/credits";

/** The credit line under the work area. Nothing for frameworks without one. */
export default function FrameworkCredit({ tool }) {
  const credit = Object.hasOwn(CREDITS, tool) ? CREDITS[tool] : null;
  if (!credit) return null;
  const parts = [];
  let rest = credit.text;
  for (const link of credit.links) {
    const [before, ...after] = rest.split(link.label);
    parts.push(before, <a href={link.href} target="_blank" rel="noreferrer" className="underline hover:text-ink">{link.label}</a>);
    rest = after.join(link.label);
  }
  parts.push(rest);
  return (
    <p data-credit className="px-4 pb-4 text-xs text-ink-3 md:px-5">
      {parts.map((part, i) => <Fragment key={i}>{part}</Fragment>)}
    </p>
  );
}
