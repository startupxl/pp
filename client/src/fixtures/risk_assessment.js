// A fintech app's launch risks.
export const title = "Launch risks for the card product";
export const full = {
  risks: [
    { id: "r1", description: "Card issuer delays approval", detail: "Partner bank review is taking 6 weeks, not 3.", likelihood: 3, impact: 5, mitigation: 40, owner: "Priya", category: "Partners" },
    { id: "r2", description: "Fraud losses above 0.5% of volume", detail: "", likelihood: 4, impact: 5, mitigation: 60, owner: "Tom", category: "Financial" },
    { id: "r3", description: "App store rejection", detail: "New KYC flow uses camera permissions.", likelihood: 2, impact: 3, mitigation: 80, owner: "Ana", category: "Technical" },
    { id: "r4", description: "Support queue overload in week one", detail: "", likelihood: 4, impact: 2, mitigation: 20, owner: "", category: "Operations" },
  ],
};
export const sparse = {};
