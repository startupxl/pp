// A growth lead deciding how to lift trial-to-paid conversion.
export const title = "Trial conversion options";
export const full = {
  mode: "decision",
  lastScanAt: "2026-11-02T10:15:00.000Z",
  nodes: [
    { id: "root", text: "How do we lift trial-to-paid from 9% to 12% by March?", x: 40, y: 260, parentId: null },
    { id: "a", text: "Change the trial", x: 300, y: 120, parentId: "root" },
    { id: "a1", text: "Shorten the trial from 30 to 14 days, as tested by two competitors", x: 560, y: 60, parentId: "a" },
    { id: "a2", text: "Ask for a card at sign-up (Stripe data: +35% paid, -50% trials)", x: 560, y: 180, parentId: "a" },
    { id: "b", text: "Change onboarding", x: 300, y: 380, parentId: "root" },
    { id: "b1", text: "Book a 15-minute setup call for every clinic", x: 560, y: 330, parentId: "b" },
    { id: "b2", text: "Other: bundle setup with practice-management vendors", x: 560, y: 440, parentId: "b" },
  ],
};
export const sparse = {};
