import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from "firebase/auth";
import Layout from "../components/Layout";
import Icon from "../components/Icon";
import { api } from "../api";
import { auth, googleProvider } from "../firebase";
import { useAuth } from "../AuthContext";
import { LEGAL_LINKS } from "../legal";

// Account & privacy: what we hold, how to get a copy, and self-serve account
// deletion. Deletion order: confirm it's really the user (fresh sign-in), the
// API deletes our data (cancelling any live PayPal subscription first), then
// the Firebase sign-in itself is deleted.
export default function Account() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const usesPassword = user?.providerData?.some((p) => p.providerId === "password");
  const usesGoogle = user?.providerData?.some((p) => p.providerId === "google.com");

  const [confirmText, setConfirmText] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function reauthenticate() {
    const current = auth.currentUser;
    if (usesPassword) {
      const credential = EmailAuthProvider.credential(current.email, password);
      await reauthenticateWithCredential(current, credential);
    } else if (usesGoogle) {
      await reauthenticateWithPopup(current, googleProvider);
    }
  }

  async function handleDelete(e) {
    e.preventDefault();
    if (confirmText !== "DELETE" || busy) return;
    setBusy(true);
    setError("");
    try {
      await reauthenticate();
    } catch (err) {
      const code = err?.code || "";
      setError(
        code.includes("wrong-password") || code.includes("invalid-credential")
          ? "That password isn't right."
          : code.includes("popup-closed")
          ? "Sign-in was cancelled, so nothing was deleted."
          : "We couldn't confirm it's you, so nothing was deleted. Try again."
      );
      setBusy(false);
      return;
    }
    try {
      await api.deleteAccount();
    } catch (err) {
      setError(err.message || "Something went wrong, so nothing was deleted. Try again.");
      setBusy(false);
      return;
    }
    try {
      await deleteUser(auth.currentUser);
      navigate("/signin", { replace: true, state: { notice: "Your account and workspaces have been deleted." } });
    } catch {
      setError(
        "Your workspaces and plan details were deleted, but we couldn't remove your sign-in. Email hello@principlepitch.com and we'll finish it."
      );
      setBusy(false);
    }
  }

  return (
    <Layout>
      <div className="max-w-[720px] mx-auto px-8 py-10">
        <h1 className="text-2xl font-bold text-primary mb-1">Account & privacy</h1>
        <p className="text-sm text-on-surface-variant mb-8">
          Signed in as <span className="font-semibold text-on-surface">{user?.email}</span>
          {usesGoogle ? " with Google" : ""}.
        </p>

        <section className="mb-8 bg-white rounded-2xl border border-outline-variant p-6">
          <h2 className="font-bold text-primary mb-2">Your data</h2>
          <p className="text-sm text-on-surface-variant mb-3">
            We keep your workspaces, your plan details and a count of your AI-assist use. We never use your data to
            train AI models. The <a href={LEGAL_LINKS.privacy} target="_blank" rel="noopener" className="underline">Privacy Policy</a>{" "}
            explains everything we collect and who processes it.
          </p>
          <p className="text-sm text-on-surface-variant">
            For a copy of your data, or to correct it, email{" "}
            <a href="mailto:hello@principlepitch.com?subject=My%20data" className="underline">hello@principlepitch.com</a> from
            this account&apos;s email address. Your plan is on{" "}
            <Link to="/billing" className="underline">Plan & billing</Link>.
          </p>
        </section>

        <section className="bg-white rounded-2xl border border-error/40 p-6">
          <h2 className="font-bold text-error mb-2 flex items-center gap-2">
            <Icon name="delete_forever" className="text-[20px]" />
            Delete your account
          </h2>
          <p className="text-sm text-on-surface-variant mb-2">
            This permanently deletes your sign-in, every workspace and your plan details. It can&apos;t be undone.
          </p>
          <p className="text-sm text-on-surface-variant mb-4">
            If you have Pro or Team, we cancel it first so you aren&apos;t charged again. Payments already made
            aren&apos;t refunded, except as our{" "}
            <a href={LEGAL_LINKS.refunds} target="_blank" rel="noopener" className="underline">Refund Policy</a> says.
          </p>

          <form onSubmit={handleDelete} className="space-y-4">
            {usesPassword && (
              <div className="space-y-1.5">
                <label htmlFor="delete-password" className="text-sm font-semibold text-on-surface">
                  Your password
                </label>
                <input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 border border-outline-variant rounded-lg"
                />
              </div>
            )}
            {!usesPassword && usesGoogle && (
              <p className="text-sm text-on-surface-variant">We&apos;ll ask you to sign in with Google again to confirm.</p>
            )}
            <div className="space-y-1.5">
              <label htmlFor="delete-confirm" className="text-sm font-semibold text-on-surface">
                Type DELETE to confirm
              </label>
              <input
                id="delete-confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoComplete="off"
                className="w-full px-4 py-2.5 border border-outline-variant rounded-lg"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-error">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy || confirmText !== "DELETE" || (usesPassword && !password)}
              className="px-4 py-2.5 rounded-lg bg-error text-white text-sm font-semibold disabled:opacity-50"
            >
              {busy ? "Deleting…" : "Delete my account"}
            </button>
          </form>
        </section>
      </div>
    </Layout>
  );
}
