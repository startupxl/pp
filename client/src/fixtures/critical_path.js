// Opening a new clinic.
export const title = "New clinic opening plan";
export const full = {
  tasks: [
    { id: "ct1", name: "Sign the lease", duration: 5, dependencies: [] },
    { id: "ct2", name: "Fit out the treatment rooms", duration: 20, dependencies: ["ct1"] },
    { id: "ct3", name: "Hire the dental team", duration: 15, dependencies: ["ct1"] },
    { id: "ct4", name: "Install X-ray equipment", duration: 4, dependencies: ["ct2"] },
    { id: "ct5", name: "Train staff on our systems", duration: 5, dependencies: ["ct3"] },
    { id: "ct6", name: "Open to patients", duration: 1, dependencies: ["ct4", "ct5"] },
  ],
};
export const sparse = {};
