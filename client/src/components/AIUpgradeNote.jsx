import { Link } from "react-router-dom";

/** Which upgrade message a 402 from /api/ai/* calls for: "paid" (Free has no AI) or "quota" (allowance used up). */
export function aiLimitKind(err) {
  if (err?.status !== 402) return null;
  return err.body?.code === "AI_PAID_ONLY" ? "paid" : "quota";
}

export default function AIUpgradeNote({ kind, className = "" }) {
  if (!kind) return null;
  return (
    <span className={className}>
      {kind === "paid" ? "AI features come with the Pro and Team plans. " : "You've used this month's AI-assist allowance. "}
      <Link to="/billing" className="font-semibold underline">
        {kind === "paid" ? "See plans" : "Upgrade your plan"}
      </Link>
      {kind === "quota" ? " or add an AI-assist pack for more." : "."}
    </span>
  );
}
