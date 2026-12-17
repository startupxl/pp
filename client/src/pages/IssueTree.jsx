import { useCallback, useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import TreeCanvas from "../components/TreeCanvas";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";

// Root texts a new tree starts with; a root still saying one of these isn't framed yet.
const STARTER_ROOTS = [
  "How can we increase operating margin by 15%?",
  "How can we increase operating margin by 15% in FY25?",
  "New node",
  "",
];
const ROOT = { id: "root", text: "How can we increase operating margin by 15%?", x: 40, y: 260, parentId: null };

const STATUS = {
  test: { label: "Test it", className: "bg-accent-tint text-accent" },
  ruled: { label: "Ruled out", className: "bg-bg-soft text-ink-3 line-through" },
};

const HINTS = {
  frame: "Write the question at the top as something you could answer with a number or a yes/no, e.g. “Why are trial sign-ups down 18% since July?”",
  break: "Add two to four branches under the question. Each one is a possible reason. Together they should cover every likely cause.",
  mece: "Check that no two branches say the same thing and nothing obvious is missing. Split vague branches into smaller ones.",
  test: "Mark the one or two branches you'll check first with “Test it”. Mark the ones your data already rules out.",
};

export function treeSteps(nodes) {
  const root = nodes.find((n) => !n.parentId);
  const branches = nodes.filter((n) => root && n.parentId === root.id);
  const nonRoot = nodes.filter((n) => n.parentId);
  const framed = Boolean(root && !STARTER_ROOTS.includes((root.text || "").trim()));
  const broken = branches.length >= 2;
  const texts = nonRoot.map((n) => (n.text || "").trim().toLowerCase());
  const mece = broken && texts.every((t) => t && t !== "new node") && new Set(texts).size === texts.length;
  const picked = nodes.some((n) => n.status === "test");
  return [
    { key: "frame", label: "Frame the question", done: framed },
    { key: "break", label: "Break it down", done: broken },
    { key: "mece", label: "Check it's MECE", done: mece },
    { key: "test", label: "Pick what to test", done: picked },
  ];
}

const COACH_ACTIONS = [{ type: "add_branch", label: "Add as a branch", payload: '{"text": "the branch", "parentText": "exact text of the branch it goes under, or leave out for the top"}' }];

const withRoot = (data) => ({ ...data, nodes: Array.isArray(data?.nodes) && data.nodes.length ? data.nodes : [ROOT] });

export default function IssueTree() {
  const { id } = useParams();
  const { loading, notFound, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withRoot });
  const [selectedId, setSelectedId] = useState(null);
  const [pickedStep, setPickedStep] = useState(null);

  const setNodes = useCallback((nodes) => update((d) => ({ ...d, nodes })), [update]);

  if (loading || notFound || !data) return <FramePlaceholder tool="issue_tree" loading={loading} />;

  const nodes = data.nodes;
  const steps = treeSteps(nodes);
  const currentStep = pickedStep || steps.find((s) => !s.done)?.key || "test";
  const selected = nodes.find((n) => n.id === selectedId);

  function setStatus(status) {
    if (!selected) return;
    update((d) => ({
      ...d,
      nodes: d.nodes.map((n) => {
        if (n.id !== selected.id) return n;
        if (n.status !== status) return { ...n, status };
        const { status: _cleared, ...rest } = n; // clicking the active tag clears it
        return rest;
      }),
    }));
  }

  function applySuggestion(s) {
    if (s.action?.type !== "add_branch") return false;
    const text = String(s.action.payload?.text || s.title || "").trim();
    if (!text) return false;
    update((d) => {
      const root = d.nodes.find((n) => !n.parentId);
      const wanted = String(s.action.payload?.parentText || "").trim().toLowerCase();
      const parent = (wanted && d.nodes.find((n) => (n.text || "").trim().toLowerCase() === wanted)) || root;
      const siblings = d.nodes.filter((n) => n.parentId === parent.id);
      const px = Number.isFinite(parent.x) ? parent.x : 40;
      const py = Number.isFinite(parent.y) ? parent.y : 40;
      return {
        ...d,
        nodes: [...d.nodes, { id: `n${Date.now()}`, text, parentId: parent.id, x: px + 260, y: py + siblings.length * 110 }],
      };
    });
    return true;
  }

  const statusButtons = selected?.parentId ? (
    <div className="flex items-center gap-1 rounded-[10px] border border-line bg-bg p-1" role="group" aria-label="Mark the selected branch">
      {Object.entries(STATUS).map(([key, s]) => (
        <button
          key={key}
          type="button"
          aria-pressed={selected.status === key}
          onClick={() => setStatus(key)}
          className={`rounded-md px-2.5 py-1 text-[13px] font-semibold ${selected.status === key ? "bg-accent-tint text-accent" : "text-ink-2 hover:bg-bg-soft"}`}
        >
          {s.label}
        </button>
      ))}
    </div>
  ) : null;

  return (
    <FrameworkFrame
      tool="issue_tree"
      title={title}
      saveState={saveState}
      onRename={rename}
      onRetry={retry}
      steps={steps}
      currentStep={currentStep}
      onStepChange={setPickedStep}
      coachActions={COACH_ACTIONS}
      onApplySuggestion={applySuggestion}
      data={data}
    >
      <div className="flex flex-col gap-3 p-4 md:p-5">
        <p className="flex items-start gap-2 rounded-[10px] border border-line bg-bg px-3 py-2 text-[13px] text-ink-2">
          <Icon name="lightbulb" className="mt-px text-[17px] text-accent" />
          {HINTS[currentStep]}
        </p>
        <TreeCanvas
          nodes={nodes}
          onNodesChange={setNodes}
          onSelectionChange={setSelectedId}
          toolbar={statusButtons}
          height="max(480px, calc(100vh - 280px))"
          emptyHint="Write your question, then branch it out with Add node."
          renderBadge={(n) =>
            STATUS[n.status] ? (
              <span className={`mono mt-1.5 inline-block rounded-md px-1.5 py-px text-[11px] ${STATUS[n.status].className}`}>
                {STATUS[n.status].label}
              </span>
            ) : null
          }
        />
      </div>
    </FrameworkFrame>
  );
}
