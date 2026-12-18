// A support lead tracing why refund requests jumped.
export const title = "Refund spike in November";
export const full = {
  problem: "Refund requests rose from 40 to 130 a week in November.",
  whys: [
    { id: "w1", text: "Customers said the meal kits arrived warm." },
    { id: "w2", text: "Boxes sat on doorsteps for up to 9 hours after delivery." },
    { id: "w3", text: "Our courier moved us to an all-day delivery window on 1 November." },
    { id: "w4", text: "We accepted their new contract without checking the delivery terms." },
    { id: "w5", text: "" },
  ],
  rootCause: "No one owns reviewing courier contract changes. Fix: ops lead signs off any change to delivery windows, and we switch to 2-hour slots by 1 December.",
};
export const sparse = {};
