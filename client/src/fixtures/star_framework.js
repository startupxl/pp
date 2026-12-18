// An engineering lead's STAR answer for a promotion review.
export const title = "Checkout migration story";
export const full = {
  situation: "In March our checkout ran on a payment provider that was shutting down in 90 days, and 30% of revenue went through it.",
  task: "As the payments lead I had to move every live subscription to the new provider without a billing outage.",
  action: "I led a team of four, built a dual-write bridge so both providers stayed in sync, and launched the switch one region at a time.",
  result: "We moved 41,000 subscriptions in 6 weeks with zero failed charges, and cut processing fees by 12%.",
};
export const sparse = {};
