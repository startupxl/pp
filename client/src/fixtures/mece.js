// A finance lead breaking down a margin drop. Revenue has only one branch so far.
export const title = "Q3 margin drop";
export const full = {
  nodes: [
    { id: "root", text: "Why did gross margin fall 4 points in Q3?", x: 40, y: 260, parentId: null },
    { id: "r", text: "Revenue", x: 300, y: 120, parentId: "root" },
    { id: "r1", text: "Discounts grew from 8% to 14% of list price", x: 560, y: 120, parentId: "r" },
    { id: "c", text: "Costs", x: 300, y: 360, parentId: "root" },
    { id: "c1", text: "Courier rates up 11% from July", x: 560, y: 300, parentId: "c" },
    { id: "c2", text: "More refunds for warm deliveries", x: 560, y: 410, parentId: "c" },
  ],
};
export const sparse = {};
