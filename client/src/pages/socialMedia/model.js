import { num } from "../../lib/num";

export const READINESS_TEXT = { launch: "Launch ready", building: "Building momentum", early: "Early stage" };

export function defaultData() {
  return {
    channels: [
      { id: "ch1", name: "X (Twitter)", purpose: "Real-time thought leadership & industry debate.", audience: "Founders, Tech-Twitter", mapped: true },
      { id: "ch2", name: "LinkedIn", purpose: "B2B networking, case studies, corporate branding.", audience: "Enterprise Clients", mapped: true },
      { id: "ch3", name: "YouTube / TikTok", purpose: "Educational deep-dives and personality-driven content.", audience: "Unmapped", mapped: false },
    ],
    voiceBalance: 65,
    pillars: [
      { id: "p1", name: "Cognitive Flow", description: "Deep work techniques and tools that help." },
      { id: "p2", name: "The Builder's Log", description: "Transparent updates on product development." },
      { id: "p3", name: "Market Insights", description: "Trends in solopreneurship and high-growth SaaS." },
    ],
    postingFrequency: 3,
    videoRatio: 40,
    communityReplies: "high",
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

const list = (v) => (Array.isArray(v) ? v : []);

/** Readiness from mapped channels and pillars (same thresholds as before), and the posting plan as counts for a 30-day month. postingFrequency is posts a day. */
export function analyzeSocial(data) {
  const channels = list(data?.channels);
  const mappedCount = channels.filter((c) => c?.mapped).length;
  const mappedPct = channels.length ? (mappedCount / channels.length) * 100 : 0;
  const pillarCount = list(data?.pillars).length;
  let readiness = "early";
  if (mappedPct >= 80 && pillarCount >= 3) readiness = "launch";
  else if (mappedPct >= 50) readiness = "building";
  const postsPerMonth = Math.round(num(data?.postingFrequency) * 30);
  const videosPerMonth = Math.round((postsPerMonth * num(data?.videoRatio)) / 100);
  return { mappedCount, mappedPct, pillarCount, readiness, postsPerMonth, videosPerMonth };
}
