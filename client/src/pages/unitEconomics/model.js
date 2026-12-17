// Unit economics: the page's existing computeEconomics, unchanged apart from
// plain-language status names and payback returned as null instead of Infinity.
export const PAYBACK_MONTHS = [1, 3, 6, 9, 12, 18, 24];

export function computeEconomics(data = {}) {
  const aov = Number(data.aov) || 0;
  const churnPct = Number(data.churnPct) || 0;
  const churn = churnPct / 100;
  const spend = Number(data.monthlySpend) || 0;
  const noCustomers = !(Number(data.newCustomers) > 0);
  const customers = Number(data.newCustomers) || 1;

  const ltv = churn > 0 ? aov / churn : aov * 100;
  const cac = spend / customers;
  const ratio = cac > 0 ? ltv / cac : 0;

  let status = "At risk";
  if (ratio >= 5) status = "Excellent";
  else if (ratio >= 3) status = "Healthy";
  else if (ratio >= 2) status = "Moderate";

  const retentionDelta = churnPct > 1 ? aov / ((churnPct - 1) / 100) - ltv : null;
  const paybackMonths = aov > 0 ? cac / aov : null;
  const payback = PAYBACK_MONTHS.map((month) => {
    const fraction = paybackMonths === null ? 0 : paybackMonths === 0 ? 1 : Math.min(1, month / paybackMonths);
    return { month, fraction, recouped: fraction >= 1 };
  });
  return { ltv, cac, ratio, status, retentionDelta, paybackMonths, payback, churnPct, noCustomers };
}
