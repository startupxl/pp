// A seed-stage SaaS founder checking whether a slow October leaves enough cash.
export const title = "Cash flow, Q3–Q4";
export const full = {
  startingBalance: 24500,
  months: [
    { id: "m1", label: "Aug", inflow: 14500, outflow: 11200, forecast: false },
    { id: "m2", label: "Sep", inflow: 12000, outflow: 13400, forecast: false },
    { id: "m3", label: "Oct", inflow: 9000, outflow: 22000, forecast: false },
    { id: "m4", label: "Nov", inflow: 15000, outflow: 10500, forecast: true },
    { id: "m5", label: "Dec", inflow: 16500, outflow: 12800, forecast: true },
  ],
  lowCashThreshold: 15000,
  paymentDelayDays: 15,
  costIncreasePct: 5,
};
export const sparse = {};
