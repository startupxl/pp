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
import { btn } from "../components/ui";

// Account & privacy: what we hold, a copy to download, and self-serve account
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
  const [copy, setCopy] = useState(""); // "", "busy", "done" or "failed"

  async function handleDownload() {
    setCopy("busy");
    try {
      const data = await api.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `principle-pitch-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setCopy("done");
    } catch {
      setCopy("failed");
    }
  }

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
      <div className="mx-auto w-full max-w-[720px] px-4 py-6 md:px-10 md:py-8">
        <h1 className="mb-1 text-[28px] font-bold tracking-[-0.02em] text-ink">Account and privacy</h1>
        <p className="mb-8 text-[15px] text-ink-2">
          Signed in as <span className="font-semibold text-ink">{user?.email}</span>
          {usesGoogle ? " with Google" : ""}.
        </p>

        <section aria-labelledby="your-data" className="mb-6 rounded-[16px] border border-line bg-bg p-6">
          <h2 id="your-data" className="mb-2 text-[17px] font-semibold text-ink">Your data</h2>
          <p className="text-sm text-ink-2 mb-3">
            We keep your workspaces, your plan details, a record of your AI-assist use and the date you accepted our terms. We never use your data to
            train AI models. The <a href={LEGAL_LINKS.privacy} target="_blank" rel="noopener" className="underline">Privacy Policy</a>{" "}
            explains everything we collect and who processes it.
          </p>
          <p className="mb-3 text-sm text-ink-2">
            You can download all of it as one file (JSON, which other software can read).
          </p>
          <button type="button" onClick={handleDownload} disabled={copy === "busy"} className={`${btn} mb-3 disabled:opacity-60`}>
            <Icon name="download" className="text-[18px]" />
            {copy === "busy" ? "Getting your data…" : "Download my data"}
          </button>
          {copy === "done" && <p role="status" className="mb-3 text-sm text-ink-2">Your data is in your downloads.</p>}
          {copy === "failed" && (
            <p role="alert" className="mb-3 text-sm text-flag">We couldn&apos;t get your data. Check your connection, then try again.</p>
          )}
          <p className="text-sm text-ink-2">
            To correct something you can&apos;t change yourself, email{" "}
            <a href="mailto:hello@principlepitch.com?subject=My%20data" className="underline">hello@principlepitch.com</a> from
            this account&apos;s email address. Your plan is on{" "}
            <Link to="/billing" className="underline">Plan and billing</Link>.
          </p>
        </section>

        <section aria-labelledby="delete-account" className="rounded-[16px] border border-[#fecdca] bg-bg p-6">
          <h2 id="delete-account" className="mb-2 flex items-center gap-2 text-[17px] font-semibold text-flag">
            <Icon name="delete_forever" className="text-[20px]" />
            Delete your account
          </h2>
          <p className="text-sm text-ink-2 mb-2">
            This permanently deletes your sign-in, every workspace and your plan details. It can&apos;t be undone.
          </p>
          <p className="text-sm text-ink-2 mb-4">
            If you have Pro or Team, we cancel it first so you aren&apos;t charged again. Payments already made
            aren&apos;t refunded, except as our{" "}
            <a href={LEGAL_LINKS.refunds} target="_blank" rel="noopener" className="underline">Refund Policy</a> says.
          </p>

          <form onSubmit={handleDelete} className="space-y-4">
            {usesPassword && (
              <div className="space-y-1.5">
                <label htmlFor="delete-password" className="block text-sm font-medium text-ink">
                  Your password
                </label>
                <input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-[10px] border border-line-2 bg-bg px-3.5 py-2.5 text-[15px] text-ink focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-tint)] focus:outline-none"
                />
              </div>
            )}
            {!usesPassword && usesGoogle && (
              <p className="text-sm text-ink-2">We&apos;ll ask you to sign in with Google again to confirm.</p>
            )}
            <div className="space-y-1.5">
              <label htmlFor="delete-confirm" className="block text-sm font-medium text-ink">
                Type DELETE to confirm
              </label>
              <input
                id="delete-confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoComplete="off"
                className="w-full rounded-[10px] border border-line-2 bg-bg px-3.5 py-2.5 text-[15px] text-ink focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-tint)] focus:outline-none"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-flag">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy || confirmText !== "DELETE" || (usesPassword && !password)}
              className="rounded-[10px] bg-flag px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a52d17] disabled:opacity-50"
            >
              {busy ? "Deleting…" : "Delete my account"}
            </button>
          </form>
        </section>

        <p className="mt-6 text-[13px] text-ink-3">
          Principle Pitch is built with open-source software. <a href="/licenses.md" target="_blank" rel="noopener" className="underline">Open-source licences</a>
        </p>
      </div>
    </Layout>
  );
}
