import { Link } from "react-router-dom";
import Icon from "../Icon";
import { usePlan } from "../../hooks/usePlan";

const NAMES = { pro: "Pro plan", team: "Team plan", free: "Free plan" };

export default function PlanCard({ collapsed }) {
  const { loading, plan, aiIncluded } = usePlan();
  if (loading) return null;
  if (collapsed) {
    return (
      <Link to="/billing" aria-label={NAMES[plan] || "Plan"} title={NAMES[plan]} className="grid place-items-center h-10 rounded-[10px] text-ink-2 hover:bg-bg-soft">
        <Icon name="workspace_premium" className="text-[20px]" />
      </Link>
    );
  }
  return (
    <div className="rounded-[10px] border border-line bg-bg-soft px-3 py-2.5 text-[13px] leading-snug">
      <b className="block text-ink">{NAMES[plan] || "Free plan"}</b>
      {aiIncluded ? (
        <span className="text-ink-2">AI coach is on for every framework.</span>
      ) : (
        <>
          <span className="text-ink-2">AI coach comes with Pro.</span>{" "}
          <Link to="/billing" className="font-semibold text-accent hover:text-accent-hover">See plans</Link>
        </>
      )}
    </div>
  );
}
