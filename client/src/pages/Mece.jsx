import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import TreeCanvas from "../components/TreeCanvas";
import Icon from "../components/Icon";
import { AnswerCard } from "../components/blocks";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { addBranch } from "../components/tree/treeOps";
import { auditDetails, toOutline, withRoot, ROOT } from "./mece/model";

const COACH_ACTIONS = [{ type: "add_branch", label: "Add as a branch", payload: '{"text": "the branch", "parentText": "exact text of the branch it goes under, or leave out for the top"}' }];

const HINTS = {
  define: "Write the problem at the top as one clear question, e.g. “Why did gross margin fall 4 points in Q3?”",
  break: "Split the question into two to four branches. Each branch is one part of the answer.",
  check: "Fix anything listed above: no two branches under the same parent should say the same thing, and every split needs at least two branches.",
};

function meceSteps(nodes, details) {
  const root = nodes.find((n) => !n.parentId);
  const defined = Boolean(root && String(root.text ?? "").trim() && root.text !== ROOT.text && root.text !== "New node");
  const broken = Boolean(root) && nodes.filter((n) => n.parentId === root.id).length >= 2;
  const clean = broken && details.overlaps.length === 0 && details.gaps.length === 0;
  return [
    { key: "define", label: "Define the problem", done: defined },
    { key: "break", label: "Break it down", done: broken },
    { key: "check", label: "Check overlaps and gaps", done: clean },
  ];
}

function issues(nodes, details) {
  const name = (id) => String(nodes.find((n) => n.id === id)?.text ?? "").trim() || "Untitled";
  return [
    ...details.overlaps.map((o) => (o.empty ? `Empty branches under "${name(o.parentId)}"` : `Overlap under "${name(o.parentId)}"`)),
    ...details.gaps.map((id) => `Only one branch under "${name(id)}"`),
  ];
}

export default function Mece() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withRoot });
  const [pickedStep, setPickedStep] = useState(null);
  const setNodes = useCallback((nodes) => update((d) => ({ ...d, nodes })), [update]);

  if (loading || notFound || !data) return <FramePlaceholder tool="mece" loading={loading} error={error} onRetry={reload} />;

  const nodes = data.nodes;
  const details = auditDetails(nodes);
  const steps = meceSteps(nodes, details);
  const currentStep = pickedStep || steps.find((s) => !s.done)?.key || "check";
  const list = issues(nodes, details);
  const hasBranches = nodes.some((n) => n.parentId);

  function applySuggestion(s) {
    if (s.action?.type !== "add_branch") return false;
    const text = String(s.action.payload?.text || s.title || "").trim();
    if (!text || !data.nodes.some((n) => !n.parentId)) return false;
    const newId = `n${Date.now()}`;
    update((d) => ({ ...d, nodes: addBranch(d.nodes, { text, parentText: s.action.payload?.parentText }, newId) || d.nodes }));
    return true;
  }

  const exportOptions = [
    { label: "Copy as outline", icon: "content_copy", onSelect: () => navigator.clipboard?.writeText(toOutline(nodes)).catch(() => {}) },
  ];

  const verdict = !hasBranches ? "Add branches to check" : list.length === 0 ? "No overlaps or gaps" : `${list.length} ${list.length === 1 ? "thing" : "things"} to fix`;

  return (
    <FrameworkFrame
      tool="mece"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={currentStep}
      onStepChange={setPickedStep}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      exportOptions={exportOptions}
      data={data}
    >
      <div className="flex flex-col gap-3 p-4 md:p-5">
        <AnswerCard label="MECE check" value={verdict} valueClassName="text-[24px]">
          {list.length > 0 && (
            <ul className="mt-1 flex flex-col gap-0.5 text-sm text-line-2">
              {list.map((t) => (
                <li key={t} className="flex items-start gap-1.5">
                  <Icon name="error" className="mt-px text-[16px] text-glow-2" />
                  {t}
                </li>
              ))}
            </ul>
          )}
        </AnswerCard>
        <p className="flex items-start gap-2 rounded-[10px] border border-line bg-bg px-3 py-2 text-[13px] text-ink-2">
          <Icon name="lightbulb" className="mt-px text-[17px] text-accent" />
          {HINTS[currentStep]}
        </p>
        <TreeCanvas
          nodes={nodes}
          onNodesChange={setNodes}
          height="max(480px, calc(100vh - 280px))"
          emptyHint="Write your question, then branch it out with Add node."
        />
      </div>
    </FrameworkFrame>
  );
}
