import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../firebase";
import { useAuth } from "../AuthContext";
import { TermsNotice } from "../components/LegalLinks";
import AuthCard, { Divider, FormError, GoogleButton, field, label, primary } from "../components/auth/AuthCard";

function friendlyAuthError(err) {
  const code = err?.code || "";
  if (code.includes("user-not-found") || code.includes("wrong-password") || code.includes("invalid-credential")) {
    return "That email and password don't match. Try again or reset your password.";
  }
  if (code.includes("too-many-requests")) return "Too many attempts. Wait a few minutes, then try again.";
  if (code.includes("popup-closed-by-user")) return "Google sign-in was closed before it finished. Try again.";
  return err?.message || "Something went wrong. Try again.";
}

export default function SignIn() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [busy, setBusy] = useState(false);

  async function run(fn) {
    setError("");
    setBusy(true);
    try {
      await fn();
      navigate(from, { replace: true });
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    setError("");
    setNotice("");
    if (!email.trim()) {
      setError("Enter your email above, then choose “Forgot your password?” again.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch {
      // Same message either way, so the form doesn't reveal which emails have accounts.
    }
    setNotice(`We've sent a reset link to ${email.trim()} if it has an account. Check your inbox.`);
  }

  return (
    <AuthCard title="Sign in to Principle Pitch" subtitle="Pick up your frameworks where you left them.">
      <FormError>{error}</FormError>
      {notice && (
        <p role="status" className="mb-5 rounded-[10px] border border-glow-1 bg-accent-tint px-3.5 py-2.5 text-sm text-ink">
          {notice}
        </p>
      )}

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => login(email, password));
        }}
      >
        <div>
          <label className={label} htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className={field} />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label className={label} htmlFor="password">Password</label>
            <button type="button" onClick={handleReset} className="text-[13px] font-medium text-accent hover:underline">
              Forgot your password?
            </button>
          </div>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </div>
        <button type="submit" disabled={busy} className={primary}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <Divider />
      <GoogleButton onClick={() => run(loginWithGoogle)} disabled={busy} />
      <div className="mt-3">
        <TermsNotice action="continuing with Google to create an account" />
      </div>

      <p className="mt-7 text-center text-sm text-ink-2">
        New to Principle Pitch?{" "}
        <Link to="/signup" className="font-semibold text-accent hover:underline">Create an account</Link>
      </p>
    </AuthCard>
  );
}
