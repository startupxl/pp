import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../Icon";
import ExportMenu from "./ExportMenu";
import { btn, btnSm } from "../ui";

function SaveStatus({ state, onRetry }) {
  if (state === "error") {
    return (
      <span role="status" className="mono flex items-center gap-1.5 whitespace-nowrap text-xs text-flag">
        <Icon name="error" className="text-[16px]" />
        Not saved
        <button type="button" onClick={onRetry} className="font-sans font-semibold text-accent underline-offset-2 hover:underline">
          Retry
        </button>
      </span>
    );
  }
  const saving = state === "saving";
  return (
    <span role="status" className={`mono flex items-center gap-1 whitespace-nowrap text-xs ${saving ? "text-ink-3" : "text-success-ink"}`}>
      <Icon name={saving ? "progress_activity" : "check_circle"} className={`text-[16px] ${saving ? "motion-safe:animate-spin" : ""}`} />
      {saving ? "Saving…" : "Saved"}
    </span>
  );
}

function TitleField({ title, onRename }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setValue(title);
          setEditing(true);
        }}
        title="Click to rename"
        className="min-w-0 truncate rounded-lg border border-transparent px-2 py-1 text-left text-[17px] font-bold tracking-[-0.01em] text-ink hover:border-line-2"
      >
        {title || "Untitled"}
      </button>
    );
  }
  const finish = (save) => {
    setEditing(false);
    const next = value.trim();
    if (save && next && next !== title) onRename?.(next);
  };
  return (
    <input
      autoFocus
      aria-label="Title"
      value={value}
      maxLength={255}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") finish(true);
        if (e.key === "Escape") finish(false);
      }}
      onBlur={() => finish(true)}
      className="min-w-0 flex-1 rounded-lg border border-accent px-2 py-1 text-[17px] font-bold text-ink shadow-[0_0_0_3px_var(--color-accent-tint)]"
    />
  );
}

export default function TopBar({ frameworkName, title, saveState, onRename, onRetry, onPresent, exportItems, panelOpen, onShowPanel }) {
  return (
    <div data-print-hide className="sticky top-0 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-bg px-4 py-2.5 md:px-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 whitespace-nowrap text-[13px] text-ink-3">
        <Icon name="arrow_back" className="text-[18px]" />
        <Link to="/library" className="hover:text-ink">Library</Link>
        <span aria-hidden="true">/</span>
        <span className="hidden sm:inline">{frameworkName}</span>
      </nav>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <TitleField key={title} title={title} onRename={onRename} />
        <SaveStatus state={saveState} onRetry={onRetry} />
      </div>
      <div className="ml-auto flex items-center gap-2">
        {!panelOpen && (
          <button type="button" className={`${btn} ${btnSm}`} onClick={onShowPanel} aria-label="Show guide and coach">
            <Icon name="lightbulb" className="text-[18px]" />
            <span className="hidden sm:inline">Guide</span>
          </button>
        )}
        <ExportMenu items={exportItems} />
        <button type="button" className={`${btn} ${btnSm}`} onClick={onPresent}>
          <Icon name="slideshow" className="text-[18px]" />
          Present
        </button>
      </div>
    </div>
  );
}
