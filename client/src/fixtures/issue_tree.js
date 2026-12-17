// Mockup sample: a tree in progress. `status` is the new optional field.
export const full = {
  nodes: [
    { id: "root", text: "Why are trial sign-ups down 18% since July?", x: 40, y: 260, parentId: null },
    { id: "a", text: "Fewer people reach the sign-up page", x: 300, y: 120, parentId: "root" },
    { id: "a1", text: "Paid search budget cut in June", x: 560, y: 60, parentId: "a", status: "test" },
    { id: "a2", text: "Organic traffic flat since spring", x: 560, y: 170, parentId: "a", status: "ruled" },
    { id: "b", text: "Fewer visitors finish signing up", x: 300, y: 300, parentId: "root" },
    { id: "b1", text: "New pricing page added a step", x: 560, y: 290, parentId: "b", status: "test" },
    { id: "c", text: "We're counting differently", x: 300, y: 450, parentId: "root" },
  ],
};

// An old document: one root node without a position.
export const sparse = {
  nodes: [{ id: "root", text: "How can we increase operating margin by 15%?", parentId: null }],
};
