import { leader } from "../../lib/leader";

export const CHANNELS = [
  { id: "blog", label: "Blog" },
  { id: "social", label: "Social" },
  { id: "email", label: "Email" },
  { id: "video", label: "Video" },
];

export const STATUSES = [
  { id: "draft", label: "Draft" },
  { id: "scheduled", label: "Scheduled" },
  { id: "published", label: "Published" },
];

export function defaultData() {
  return {
    objectives: [
      { id: "o1", title: "Brand Authority", description: "Establish the product as the #1 tool for solopreneurs." },
      { id: "o2", title: "Product Launch", description: "Drive signups for the new module." },
      { id: "o3", title: "Retention", description: "Increase active daily usage through education." },
    ],
    items: [
      { id: "i1", title: "Scaling Fast", channel: "blog", date: "", status: "scheduled" },
      { id: "i2", title: "System Tease", channel: "social", date: "", status: "scheduled" },
      { id: "i3", title: "10m Workflow", channel: "video", date: "", status: "draft" },
      { id: "i4", title: "Weekly Intel", channel: "email", date: "", status: "published" },
    ],
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

export const isChannel = (id) => CHANNELS.some((c) => c.id === id);

/** Pieces per channel and status, share published, and the channel with the most (null on a tie, so the page never claims a false leader). */
export function analyzeCalendar(data) {
  const items = Array.isArray(data?.items) ? data.items : [];
  const count = (key, value) => items.filter((i) => i?.[key] === value).length;
  const byChannel = CHANNELS.map((c) => ({ ...c, count: count("channel", c.id) }));
  const unlisted = items.filter((i) => !isChannel(i?.channel)).length;
  const top = leader(items.map((i) => i?.channel));
  const published = count("status", "published");
  return {
    byChannel,
    unlisted,
    published,
    scheduled: count("status", "scheduled"),
    draft: count("status", "draft"),
    completion: items.length ? (published / items.length) * 100 : 0,
    busiestChannel: top === null ? null : CHANNELS.find((c) => c.id === top)?.label ?? String(top),
    total: items.length,
  };
}
