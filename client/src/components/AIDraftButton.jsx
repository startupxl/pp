import { useState } from "react";
import Icon from "./Icon";
import { api } from "../api";
import AIUpgradeNote, { aiLimitKind } from "./AIUpgradeNote";

/**
 * Small inline "Draft with AI" button for a single field. Calls onInsert(text)
 * with a generated starter draft the caller can drop into its own state.
 * Counts as one AI-assist action against the user's monthly plan allowance.
 */
export default function AIDraftButton({ toolKey, fieldLabel, context, onInsert, className = "" }) {
  const [busy, setBusy] = useState(false);
  const [limitKind, setLimitKind] = useState(null);
  const [error, setError] = useState("");

  async function handleClick() {
    if (busy) return;
    setBusy(true);
    setError("");
    setLimitKind(null);
    try {
      const res = await api.aiDraft({ tool: toolKey, fieldLabel, context });
      onInsert?.(res.text);
    } catch (err) {
      if (aiLimitKind(err)) setLimitKind(aiLimitKind(err));
      else setError(err.message || "Could not generate a draft.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline disabled:opacity-50"
      >
        <Icon name="auto_awesome" className="text-[14px]" />
        {busy ? "Drafting…" : `Draft ${fieldLabel ? `"${fieldLabel}"` : "this"} with AI`}
      </button>
      <AIUpgradeNote kind={limitKind} className="text-[11px] text-error" />
      {error && !limitKind && <span className="text-[11px] text-error">{error}</span>}
    </span>
  );
}
