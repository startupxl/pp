import Icon from "../Icon";

/** Where you are in the framework. Navigational only: any step can be opened. */
export default function StepsBar({ steps, currentStep, onStepChange }) {
  return (
    <nav aria-label="Steps" data-print-hide className="relative overflow-x-auto border-b border-line bg-bg px-4 md:px-5">
      <ol className="flex min-w-max">
        {steps.map((step, i) => {
          const current = step.key === currentStep;
          return (
            <li key={step.key}>
              <button
                type="button"
                onClick={() => onStepChange?.(step.key)}
                aria-current={current ? "step" : undefined}
                className={`mr-4 flex items-center gap-2 border-b-2 py-2.5 pr-4 text-[13px] ${
                  current ? "border-accent font-semibold text-ink" : step.done ? "border-transparent text-ink-2 hover:text-ink" : "border-transparent text-ink-3 hover:text-ink"
                }`}
              >
                <span
                  className={`mono grid h-[22px] w-[22px] place-items-center rounded-full border-[1.5px] text-[11px] font-medium ${
                    step.done ? "border-success bg-success text-white" : current ? "border-accent text-accent" : "border-line-2"
                  }`}
                >
                  {step.done ? <Icon name="check" className="text-[14px]" /> : i + 1}
                </span>
                {step.label}
                {step.done && <span className="sr-only">(done)</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
