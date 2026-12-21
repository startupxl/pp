import { useCallback, useState } from "react";
import Layout from "../Layout";
import TopBar from "./TopBar";
import StepsBar from "./StepsBar";
import CoachPanel from "./CoachPanel";
import FrameworkCredit from "./FrameworkCredit";
import PresentMode from "./PresentMode";
import { usePlan } from "../../hooks/usePlan";
import { getFrameworkGuide } from "../../frameworkGuides";
import "./frame-print.css";

const PANEL_KEY = "pp.panel";

function initialPanelOpen() {
  try {
    const stored = localStorage.getItem(PANEL_KEY);
    if (stored) return stored === "open";
  } catch {
    /* ignore */
  }
  // Open beside the work on wide screens; on phones it's a sheet the person opens.
  return window.matchMedia?.("(min-width: 1024px)").matches ?? true;
}

/**
 * The chrome every framework page shares: top bar (back, rename, save status,
 * Export, Present), optional steps bar, and the Guide / Coach panel.
 * The page renders only its work area as children.
 */
export default function FrameworkFrame({
  tool,
  title,
  saveState = "saved",
  onRename,
  onRetry,
  steps,
  currentStep,
  onStepChange,
  coachActions,
  onApplySuggestion,
  data,
  exportOptions = [],
  children,
}) {
  const { aiIncluded } = usePlan();
  const [panelOpen, setPanelOpen] = useState(initialPanelOpen);
  const [tab, setTab] = useState("guide");
  const [presenting, setPresenting] = useState(false);
  const [pitchPending, setPitchPending] = useState(false);
  const frameworkName = getFrameworkGuide(tool)?.name || "Framework";

  const setPanel = (open) => {
    setPanelOpen(open);
    try {
      localStorage.setItem(PANEL_KEY, open ? "open" : "closed");
    } catch {
      /* ignore */
    }
  };
  const exitPresent = useCallback(() => setPresenting(false), []);

  const exportItems = [
    { label: "Download PDF", icon: "picture_as_pdf", onSelect: () => window.print() },
    ...exportOptions,
    ...(aiIncluded
      ? [
          {
            label: "Turn into a pitch",
            icon: "campaign",
            onSelect: () => {
              setPanel(true);
              setTab("coach");
              setPitchPending(true);
            },
          },
        ]
      : []),
  ];

  return (
    <Layout collapsed>
      <div className="flex min-h-screen flex-col">
        <TopBar
          frameworkName={frameworkName}
          title={title}
          saveState={saveState}
          onRename={onRename}
          onRetry={onRetry}
          onPresent={() => setPresenting(true)}
          exportItems={exportItems}
          panelOpen={panelOpen}
          onShowPanel={() => setPanel(true)}
        />
        {steps?.length > 0 && <StepsBar steps={steps} currentStep={currentStep} onStepChange={onStepChange} />}
        <h1 data-print-title className="hidden px-1 pb-4 text-2xl font-bold text-ink">{title}</h1>
        <div data-frame-body className={`flex-1 lg:grid ${panelOpen ? "lg:grid-cols-[minmax(0,1fr)_320px]" : ""}`}>
          <div data-work-area className="relative min-w-0">
            <PresentMode active={presenting} title={title} onExit={exitPresent}>
              {children}
              <FrameworkCredit tool={tool} />
            </PresentMode>
          </div>
          {panelOpen && (
            <CoachPanel
              tab={tab}
              onTab={setTab}
              aiIncluded={aiIncluded}
              onHide={() => setPanel(false)}
              tool={tool}
              title={title}
              data={data}
              coachActions={coachActions}
              onApplySuggestion={onApplySuggestion}
              pitchPending={pitchPending}
              onPitchStarted={() => setPitchPending(false)}
            />
          )}
        </div>
      </div>
    </Layout>
  );
}
