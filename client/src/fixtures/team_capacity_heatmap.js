// A head of operations checking next month's load before approving a launch.
export const title = "January capacity";
export const full = {
  weeks: ["Jan 6", "Jan 13", "Jan 20", "Jan 27", "Feb 3"],
  departments: [
    { id: "dep1", name: "Product Design", capacityHours: 45, hours: [42, 45, 52, 60, 48] },
    { id: "dep2", name: "Engineering", capacityHours: 45, hours: [58, 62, 65, 55, 45] },
    { id: "dep3", name: "Marketing", capacityHours: 40, hours: [30, 32, 35, 42, 45] },
    { id: "dep4", name: "Support", capacityHours: 40, hours: [36, 38, 41, 39, 37] },
  ],
  openHeadcount: 4,
  projectedGapRoles: 6,
};
export const sparse = {};
