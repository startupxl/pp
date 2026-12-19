// A B2B invoicing tool mapping how small agencies find and adopt it.
export const title = "Agency owner journey";
export const full = {
  stages: [
    { id: "awareness", name: "Awareness", subtitle: "Late payments start to hurt", actions: ["Searches 'chase unpaid invoices'", "Asks peers in a Slack group"], feelings: "Frustrated that clients pay 60 days late.", touchpoints: ["Google search", "Founder community"], friction: 20 },
    { id: "consideration", name: "Consideration", subtitle: "Compares three tools", actions: ["Reads pricing pages", "Watches a demo video"], feelings: "Unsure which tool fits a 6-person team.", touchpoints: ["Pricing page", "YouTube"], friction: 45 },
    { id: "purchase", name: "Purchase", subtitle: "Starts a paid plan", actions: ["Enters card details"], feelings: "Worried about switching mid-month.", touchpoints: ["Checkout"], friction: 25 },
    { id: "onboarding", name: "Onboarding", subtitle: "Sends the first invoice", actions: ["Imports clients from a spreadsheet"], feelings: "Relieved once the first reminder goes out.", touchpoints: ["Welcome email", "Import screen"], friction: 65 },
    { id: "retention", name: "Retention", subtitle: "Recommends it", actions: ["Invites a co-founder"], feelings: "Proud of cash flow for the first time.", touchpoints: ["Monthly report email"], friction: 10 },
  ],
};
export const sparse = {};
