import { useState } from "react";
import { useParams } from "react-router-dom";
import FrameworkFrame from "../components/frame/FrameworkFrame";
import { FramePlaceholder } from "../components/frame/FramePlaceholder";
import Icon from "../components/Icon";
import { useFrameworkDoc } from "../hooks/useFrameworkDoc";
import { card, btn, btnSm, field } from "../components/ui";
import { AnswerCard, EmptyHint, ItemList, LineField, NumberField, ProgressField, RemoveButton } from "../components/blocks";
import { clamp, num } from "../lib/num";
import { coachText } from "../lib/coach";
import { has } from "../lib/text";
import { READINESS_TEXT, analyzeSocial, withDefaults } from "./socialMedia/model";

const COACH_ACTIONS = [
  { type: "add_pillar", label: "Add this pillar", payload: '{"name": "the topic", "description": "what it covers"}' },
];

const PILLAR_FIELDS = [
  { key: "name", label: "Name", type: "text", placeholder: "Topic" },
  { key: "description", label: "What it covers", type: "textarea", placeholder: "What it covers", width: "min-w-0 flex-[2] basis-56" },
];
const REPLIES = [
  { value: "low", label: "Low", hint: "Reply when asked a direct question" },
  { value: "high", label: "High", hint: "Reply to almost everything" },
];

const list = (v) => (Array.isArray(v) ? v : []);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function AddChannel({ onAdd }) {
  const [name, setName] = useState("");
  return (
    <form
      aria-label="Add a channel"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onAdd(name.trim());
        setName("");
      }}
      className="mt-3 flex gap-2"
    >
      <input aria-label="New channel" placeholder="e.g. Newsletter" value={name} onChange={(e) => setName(e.target.value)} className={`${field} flex-1`} />
      <button type="submit" className={`${btn} ${btnSm}`}>
        <Icon name="add" className="text-[16px]" /> Add channel
      </button>
    </form>
  );
}

export default function SocialMediaStrategy() {
  const { id } = useParams();
  const { loading, notFound, error, reload, data, title, saveState, update, rename, retry } = useFrameworkDoc({ id, defaults: withDefaults });

  if (loading || notFound || !data) return <FramePlaceholder tool="social_media_strategy" loading={loading} error={error} onRetry={reload} />;

  const a = analyzeSocial(data);
  const channels = list(data.channels);
  const set = (patch) => update((d) => ({ ...d, ...patch }));
  const setChannel = (i, patch) => update((d) => ({ ...d, channels: list(d.channels).map((c, j) => (j === i ? { ...c, ...patch } : c)) }));
  const removeChannel = (i) => update((d) => ({ ...d, channels: list(d.channels).filter((_, j) => j !== i) }));
  const addChannel = (name) => update((d) => ({ ...d, channels: [...list(d.channels), { id: `ch${Date.now()}`, name, purpose: "", audience: "", mapped: false }] }));

  function applySuggestion(s) {
    if (s.action?.type !== "add_pillar") return false;
    const p = s.action.payload || {};
    const name = coachText(p.name);
    if (!name) return false;
    update((d) => ({ ...d, pillars: [...list(d.pillars), { id: `p${Date.now()}`, name, description: coachText(p.description) }] }));
    return true;
  }

  return (
    <FrameworkFrame tool="social_media_strategy" title={title} saveState={saveState} onRename={rename} onRetry={retry} coachActions={COACH_ACTIONS} onApplySuggestion={applySuggestion} data={data}>
      <div className="flex flex-col gap-4 p-4 md:p-5">
        <AnswerCard
          label="Readiness"
          value={READINESS_TEXT[a.readiness]}
          valueClassName="text-[28px]"
          sub={`${a.mappedCount} of ${plural(channels.length, "channel")} ${channels.length === 1 ? "has" : "have"} a clear audience. ${plural(a.pillarCount, "content pillar")}.`}
        >
          {a.readiness !== "launch" && <p className="text-xs text-line-2">Launch ready means at least 80% of channels mapped and three pillars.</p>}
        </AnswerCard>

        <section className={`${card} p-4`} aria-labelledby="sm-channels">
          <h2 id="sm-channels" className="mb-3 text-[15px] font-bold text-ink">Channels</h2>
          {channels.length === 0 ? (
            <EmptyHint example="LinkedIn, to show how we solve real problems">Add the first place you'll post.</EmptyHint>
          ) : (
            <ul aria-label="Channels" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {channels.map((c, i) => {
                const n = i + 1;
                return (
                  <li key={i} className="flex flex-col gap-2 rounded-[12px] border border-line p-3">
                    <div className="flex items-start gap-1">
                      <LineField label={`Channel ${n}`} value={String(c?.name ?? "")} placeholder="Name the channel" onChange={(name) => setChannel(i, { name })} className="flex-1 font-semibold" />
                      <RemoveButton label={`Remove channel ${n}`} onClick={() => removeChannel(i)} />
                    </div>
                    <div>
                      <p aria-hidden="true" className="mb-1 text-xs text-ink-3">Purpose</p>
                      <LineField label={`Purpose, channel ${n}`} value={String(c?.purpose ?? "")} placeholder="Why you're there" onChange={(purpose) => setChannel(i, { purpose })} className="w-full" />
                    </div>
                    <div>
                      <p aria-hidden="true" className="mb-1 text-xs text-ink-3">Audience</p>
                      <LineField label={`Audience, channel ${n}`} value={String(c?.audience ?? "")} placeholder="Who you'll reach" onChange={(audience) => setChannel(i, { audience })} className="w-full" />
                    </div>
                    <label className="flex items-center gap-2 py-1 text-sm text-ink-2">
                      <input
                        type="checkbox"
                        aria-label={`Audience mapped, channel ${n}`}
                        checked={Boolean(c?.mapped)}
                        onChange={(e) => setChannel(i, { mapped: e.target.checked })}
                        className="h-4 w-4 accent-[var(--color-accent)]"
                      />
                      Audience mapped
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          <AddChannel onAdd={addChannel} />
        </section>

        <div className="grid items-start gap-4 md:grid-cols-2">
          <section className={`${card} p-4`} aria-labelledby="sm-voice">
            <h2 id="sm-voice" className="mb-3 text-[15px] font-bold text-ink">Voice</h2>
            <ProgressField label="Voice, from polished to personal" value={data.voiceBalance} onChange={(voiceBalance) => set({ voiceBalance })} />
            <div aria-hidden="true" className="mt-1 flex justify-between pr-12 text-xs text-ink-3">
              <span>Polished</span>
              <span>Personal</span>
            </div>
            <p className="mt-3 text-[13px] text-ink-2">
              {num(data.voiceBalance) >= 60 ? "Personal, story-driven tone. Good for founder-led brands." : "Polished, professional tone. Good for building enterprise trust."}
            </p>
          </section>

          <section className={`${card} p-4`} aria-labelledby="sm-rhythm">
            <h2 id="sm-rhythm" className="mb-3 text-[15px] font-bold text-ink">Rhythm</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p aria-hidden="true" className="mb-1 text-xs text-ink-3">Posts a day</p>
                <NumberField label="Posts a day" min="0" value={data.postingFrequency} onChange={(postingFrequency) => set({ postingFrequency })} />
              </div>
              <div>
                <p aria-hidden="true" className="mb-1 text-xs text-ink-3">Video share</p>
                <NumberField label="Video share" suffix="%" min="0" max="100" value={data.videoRatio} onChange={(v) => set({ videoRatio: clamp(v, 0, 100) })} />
              </div>
            </div>
            <p className="mt-2 text-[13px] text-ink-2">
              {a.postsPerMonth > 0 ? `About ${plural(a.postsPerMonth, "post")} a month, ${a.videosPerMonth} of them video.` : "Set how often you'll post to see the monthly plan."}
            </p>
            <div role="radiogroup" aria-label="Community replies" className="mt-4">
              <p aria-hidden="true" className="mb-1 text-xs text-ink-3">Community replies</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {REPLIES.map((r) => {
                  const on = data.communityReplies === r.value;
                  return (
                    <label key={r.value} className={`flex cursor-pointer items-start gap-2 rounded-[10px] border px-3 py-2 text-sm ${on ? "border-accent bg-accent-tint" : "border-line-2"}`}>
                      <input type="radio" name="sm-replies" aria-label={r.label} value={r.value} checked={on} onChange={() => set({ communityReplies: r.value })} className="mt-0.5 accent-[var(--color-accent)]" />
                      <span>
                        <span className="block font-semibold text-ink">{r.label}</span>
                        <span className="block text-xs text-ink-2">{r.hint}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {has(data.communityReplies) && !REPLIES.some((r) => r.value === data.communityReplies) && (
                <p className="mt-2 text-xs text-ink-2">{`Saved as ${data.communityReplies}. Choose Low or High to change it.`}</p>
              )}
            </div>
          </section>
        </div>

        <section className={`${card} p-4`} aria-labelledby="sm-pillars">
          <h2 id="sm-pillars" className="text-[15px] font-bold text-ink">Content pillars</h2>
          <p className="mb-3 text-[13px] text-ink-3">The few topics you'll keep coming back to.</p>
          <ItemList
            label="Content pillars"
            itemLabel="pillar"
            items={list(data.pillars)}
            onChange={(pillars) => set({ pillars })}
            fields={PILLAR_FIELDS}
            idPrefix="p"
            addLabel="Add pillar"
            empty="No pillars yet."
            emptyExample="Customer stories, how a real shop closes its month in an hour"
          />
        </section>
      </div>
    </FrameworkFrame>
  );
}
