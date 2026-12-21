import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import TreeCanvas from "../components/TreeCanvas";
import Icon from "../components/Icon";
import { AnswerCard, CheckList, Stat } from "../components/blocks";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { addBranch } from "../components/tree/treeOps";
import { computeIntegrity, integrityLevel, toMermaid, downloadText, withRoot, ROOT } from "./logicTree/model";

const COACH_ACTIONS = [{ type: "add_branch", label: "Add as a branch", payload: '{"text": "the branch", "parentText": "exact text of the branch it goes under, or leave out for the top"}' }];

const LEVEL_TEXT = { "Needs Review": "Needs review", Optimal: "Optimal", Developing: "Developing", Early: "Early" };

const MODES = [
  { value: "symptom", label: "Symptom-driven", hint: "Start from a problem and ask “why?” down the tree." },
  { value: "decision", label: "Decision-driven", hint: "Start from a goal and ask “how?” down the tree." },
];

const HINTS = {
  root: "Write the question at the top. For a symptom tree, the problem you see; for a decision tree, the goal you want.",
  branch: "Add two or more branches under every question. Add “Other” where you can't name every option.",
  detail: "Give every end point a source, a number or a next step, at least 20 characters.",
};

function treeSteps(nodes, integrity) {
  const root = nodes.find((n) => !n.parentId);
  const asked = Boolean(root && String(root.text ?? "").trim() && root.text !== ROOT.text && root.text !== "New node");
  const [, exhaustive, evidence] = integrity.checklist;
  return [
    { key: "root", label: "Ask the root question", done: asked },
    { key: "branch", label: "Branch it out", done: exhaustive.done },
    { key: "detail", label: "Add detail to the ends", done: evidence.done },
  ];
}

export default function LogicTree() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withRoot });
  const [pickedStep, setPickedStep] = useState(null);
  const setNodes = useCallback((nodes) => update((d) => ({ ...d, nodes })), [update]);

  if (loading || notFound || !data) return <FramePlaceholder tool="logic_tree" loading={loading} error={error} onRetry={reload} />;

  const nodes = data.nodes;
  const mode = data.mode === "decision" ? "decision" : "symptom";
  const integrity = computeIntegrity(nodes);
  const level = LEVEL_TEXT[integrityLevel(integrity)];
  const steps = treeSteps(nodes, integrity);
  const currentStep = pickedStep || steps.find((s) => !s.done)?.key || "detail";

  function applySuggestion(s) {
    if (s.action?.type !== "add_branch") return false;
    const text = String(s.action.payload?.text || s.title || "").trim();
    if (!text || !data.nodes.some((n) => !n.parentId)) return false;
    const newId = `n${Date.now()}`;
    update((d) => ({ ...d, nodes: addBranch(d.nodes, { text, parentText: s.action.payload?.parentText }, newId) || d.nodes }));
    return true;
  }

  const exportOptions = [
    { label: "Download as Mermaid", icon: "download", onSelect: () => downloadText(`${title || "logic-tree"}.mmd`, toMermaid(nodes)) },
  ];

  return (
    <FrameworkFrame
      tool="logic_tree"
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
        <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="flex flex-col gap-3">
            <AnswerCard label="Tree health" value={level} valueClassName="text-[28px]" sub={`Path coverage ${integrity.pathCoverage}%`}>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                <div className="h-full rounded-full bg-glow-1" style={{ width: `${integrity.pathCoverage}%` }} />
              </div>
            </AnswerCard>
            <div role="radiogroup" aria-label="Tree type" className="flex flex-wrap gap-2">
              {MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={mode === m.value}
                  onClick={() => mode !== m.value && update((d) => ({ ...d, mode: m.value }))}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${mode === m.value ? "border-accent bg-accent-tint text-accent" : "border-line-2 text-ink-2 hover:border-ink-3"}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-[13px] text-ink-3">{MODES.find((m) => m.value === mode).hint}</p>
            <Stat label="Duplicate branches" value={integrity.fallacyCount} />
          </div>
          <CheckList
            label="Tree checks"
            items={integrity.checklist.map((c) => ({ label: c.label, hint: c.description, pass: c.done }))}
          />
        </div>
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
