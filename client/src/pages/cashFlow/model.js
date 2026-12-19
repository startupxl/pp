import { num } from "../../lib/num";

export function defaultData() {
  return {
    startingBalance: 24500,
    months: [
      { id: "m1", label: "Aug", inflow: 14500, outflow: 11200, forecast: false },
      { id: "m2", label: "Sep", inflow: 12000, outflow: 13400, forecast: false },
      { id: "m3", label: "Oct", inflow: 9000, outflow: 22000, forecast: false },
      { id: "m4", label: "Nov", inflow: 15000, outflow: 10500, forecast: true },
    ],
    lowCashThreshold: 5000,
    paymentDelayDays: 0,
    costIncreasePct: 0,
  };
}

export const withDefaults = (stored) => ({ ...defaultData(), ...(stored || {}) });

/** What each stored status means, in words. */
export const STATUS_TEXT = { Healthy: "Healthy", Stable: "Spending more than earning", Alert: "Low cash" };

const LOW_CASH_DEFAULT = 5000;

/** The month-by-month balance and the what-if runway. Same formula as before; odd values count as 0. */
export function analyzeCashFlow(data) {
  const months = Array.isArray(data?.months) ? data.months : [];
  const threshold = data?.lowCashThreshold === undefined || data?.lowCashThreshold === null ? LOW_CASH_DEFAULT : num(data.lowCashThreshold);
  const delayDays = num(data?.paymentDelayDays);
  const costIncreasePct = num(data?.costIncreasePct);

  let balance = num(data?.startingBalance);
  const rows = months.map((m) => {
    const inflow = num(m?.inflow);
    const outflow = num(m?.outflow) * (1 + costIncreasePct / 100);
    const net = inflow - outflow;
    balance += net;
    const status = balance < 0 ? "Alert" : balance < threshold ? "Alert" : net < 0 ? "Stable" : "Healthy";
    return { ...m, inflow, outflow, net, balance, status };
  });

  const lowCashRow = rows.find((r) => r.balance < threshold);
  const avgInflow = rows.length ? rows.reduce((s, r) => s + r.inflow, 0) / rows.length : 0;
  const delayImpact = (avgInflow / 30) * delayDays;
  const avgNetBurn = rows.length ? -(rows.reduce((s, r) => s + r.net, 0) / rows.length) : 0;
  const adjustedBurn = avgNetBurn + avgInflow * (costIncreasePct / 100);
  const baseRunway = avgNetBurn > 0 ? balance / avgNetBurn : Infinity;
  const adjustedRunway = adjustedBurn > 0 ? (balance - delayImpact) / adjustedBurn : Infinity;
  const runwayImpactMonths = baseRunway === Infinity || adjustedRunway === Infinity ? 0 : adjustedRunway - baseRunway;

  return {
    rows,
    endingBalance: balance,
    lowCashRow,
    threshold,
    avgInflow,
    avgOutflow: rows.length ? rows.reduce((s, r) => s + r.outflow, 0) / rows.length : 0,
    baseRunway,
    adjustedRunway,
    runwayImpactMonths,
    minReserve: Math.max(0, threshold - delayImpact),
  };
}
