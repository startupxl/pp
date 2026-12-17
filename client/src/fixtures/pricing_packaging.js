// A design collaboration tool's plans.
export const title = "Do our plans fit how teams buy?";
export const full = {
  tiers: [
    { id: "starter", name: "Starter", price: 12, users: 2400 },
    { id: "team", name: "Team", price: 45, users: 800 },
    { id: "business", name: "Business", price: 300, users: 60 },
  ],
  competitors: [
    { id: "compA", name: "Figma", features: { "Version history": true, "SSO / SAML": true, "Client review links": false } },
    { id: "compB", name: "Miro", features: { "Version history": false, "SSO / SAML": true, "Client review links": true } },
  ],
  featureList: ["Version history", "SSO / SAML", "Client review links"],
  ourFeatures: { "Version history": true, "SSO / SAML": false, "Client review links": true },
};
export const sparse = {};
