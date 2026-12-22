import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { test, expect, vi, beforeEach } from "vitest";

const { auth, api, sendPasswordResetEmail, resetPlanCache } = vi.hoisted(() => ({
  resetPlanCache: vi.fn(),
  auth: { user: { email: "ada@example.com", providerData: [{ providerId: "password" }] }, login: vi.fn(), signup: vi.fn(), loginWithGoogle: vi.fn(), logout: vi.fn() },
  api: {
    getBillingStatus: vi.fn(),
    getAIUsage: vi.fn(),
    getBillingConfig: vi.fn(),
    listDocuments: vi.fn(),
    getSessions: vi.fn(),
    deleteAccount: vi.fn(),
    exportData: vi.fn(),
    confirmSubscription: vi.fn(),
    cancelSubscription: vi.fn(),
  },
  sendPasswordResetEmail: vi.fn(),
}));
vi.mock("../AuthContext", () => ({ useAuth: () => auth }));
vi.mock("../api", () => ({ api }));
vi.mock("../hooks/usePlan", () => ({ usePlan: () => ({ loading: false, plan: "pro", aiIncluded: true }), resetPlanCache }));
vi.mock("../firebase", () => ({ auth: { currentUser: {} }, googleProvider: {} }));
vi.mock("firebase/auth", () => ({
  EmailAuthProvider: { credential: vi.fn() },
  deleteUser: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  reauthenticateWithPopup: vi.fn(),
  sendPasswordResetEmail: (...a) => sendPasswordResetEmail(...a),
}));

import SignIn from "./SignIn";
import SignUp from "./SignUp";
import Billing from "./Billing";
import Account from "./Account";

const show = (Page, path = "/") => render(<MemoryRouter initialEntries={[path]}><Page /></MemoryRouter>);

beforeEach(() => {
  vi.clearAllMocks();
  api.getBillingStatus.mockResolvedValue({ plan: "pro", status: "active", currentPeriodEnd: "2027-01-17" });
  api.getAIUsage.mockResolvedValue({ aiIncluded: true, used: 12, monthlyActions: 150, addonBalance: 0 });
  api.getBillingConfig.mockResolvedValue({ configured: true });
  api.listDocuments.mockResolvedValue({ documents: [] });
  api.getSessions.mockResolvedValue({ sessions: [] });
});

test("sign up keeps the Terms and Privacy links and the 18+ line, and submits", async () => {
  show(SignUp);
  expect(screen.getAllByRole("link", { name: "Terms of Service" })[0]).toHaveAttribute("href", "https://principlepitch.com/terms");
  expect(screen.getAllByRole("link", { name: "Privacy Policy" })[0]).toHaveAttribute("href", "https://principlepitch.com/privacy");
  expect(screen.getAllByText(/You must be 18 or older/).length).toBeGreaterThan(0);
  expect(screen.getByRole("img", { name: "Principle Pitch" })).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText("Your name"), "Ada");
  await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
  await userEvent.type(screen.getByLabelText("Password"), "secret12");
  await userEvent.type(screen.getByLabelText("Confirm password"), "secret12");
  await userEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect(auth.signup).toHaveBeenCalledWith("ada@example.com", "secret12", "Ada");
});

test("sign in shows a plain message when the password is wrong", async () => {
  auth.login.mockRejectedValue({ code: "auth/invalid-credential" });
  show(SignIn);
  await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
  await userEvent.type(screen.getByLabelText("Password"), "nope");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("That email and password don't match. Try again or reset your password.");
});

test("sign in can send a password reset email", async () => {
  sendPasswordResetEmail.mockResolvedValue();
  show(SignIn);
  await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");
  await userEvent.click(screen.getByRole("button", { name: "Forgot your password?" }));
  expect(sendPasswordResetEmail).toHaveBeenCalledWith(expect.anything(), "ada@example.com");
  expect(await screen.findByRole("status")).toHaveTextContent(/reset link to ada@example.com/);
});

test("billing shows the current plan", async () => {
  show(Billing);
  const current = await screen.findByRole("region", { name: "Your plan" });
  expect(current).toHaveTextContent("Pro");
  expect(current).toHaveTextContent("12 of 150 AI actions used this month");
  expect(screen.getByRole("button", { name: "Cancel my subscription" })).toBeInTheDocument();
});

test("sign up asks for at least 8 characters in a password", async () => {
  show(SignUp);
  expect(screen.getByLabelText("Password")).toHaveAttribute("minlength", "8");
  expect(screen.getByLabelText("Password")).toHaveAccessibleDescription("At least 8 characters.");
  expect(screen.getByLabelText("Confirm password")).toHaveAttribute("minlength", "8");
});

test("account gives people a file with all their data", async () => {
  const link = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () { link.file = this.download; });
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
  api.exportData.mockResolvedValue({ documents: [{ title: "Plan" }] });
  show(Account);
  await userEvent.click(screen.getByRole("button", { name: "Download my data" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Your data is in your downloads.");
  expect(link.file).toMatch(/^principle-pitch-data-\d{4}-\d\d-\d\d\.json$/);
  expect(await URL.createObjectURL.mock.calls[0][0].text()).toContain('"title": "Plan"');

  api.exportData.mockRejectedValue(new Error("down"));
  await userEvent.click(screen.getByRole("button", { name: "Download my data" }));
  expect(await screen.findByText(/couldn't get your data/)).toBeInTheDocument();
  link.mockRestore();
});

test("account links the open-source licences", () => {
  show(Account);
  expect(screen.getByRole("link", { name: "Open-source licences" })).toHaveAttribute("href", "/licenses.md");
});

test("account keeps delete behind a typed confirmation", async () => {
  show(Account);
  const del = screen.getByRole("button", { name: "Delete my account" });
  expect(del).toBeDisabled();
  await userEvent.type(screen.getByLabelText("Your password"), "secret12");
  await userEvent.type(screen.getByLabelText("Type DELETE to confirm"), "DELETE");
  expect(del).toBeEnabled();
});

test("billing refreshes the plan everywhere once PayPal confirms the upgrade", async () => {
  api.confirmSubscription.mockResolvedValue({ plan: "pro", status: "active" });
  show(Billing, "/billing?subscription_id=I-123");
  await screen.findByText(/subscription is confirmed/);
  expect(api.confirmSubscription).toHaveBeenCalledWith("I-123");
  expect(resetPlanCache).toHaveBeenCalled();
});

test("billing doesn't say it's confirmed while PayPal is still working, or when it isn't active", async () => {
  api.confirmSubscription.mockResolvedValue({ plan: "free", status: "approved" });
  const { unmount } = show(Billing, "/billing?subscription_id=I-123");
  await screen.findByText(/PayPal is still processing your payment/);
  expect(screen.queryByText(/is confirmed/)).toBeNull();
  unmount();
  api.confirmSubscription.mockResolvedValue({ plan: "free", status: "cancelled" });
  show(Billing, "/billing?subscription_id=I-123");
  await screen.findByText(/isn't active in PayPal/);
  expect(screen.queryByText(/is confirmed/)).toBeNull();
});

test("billing refreshes the plan everywhere after cancelling", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  api.cancelSubscription.mockResolvedValue({ currentPeriodEnd: "2027-01-17" });
  show(Billing);
  await userEvent.click(await screen.findByRole("button", { name: "Cancel my subscription" }));
  await screen.findByText(/subscription is cancelled/);
  expect(resetPlanCache).toHaveBeenCalled();
});
