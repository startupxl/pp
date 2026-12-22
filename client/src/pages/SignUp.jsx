import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { TermsNotice } from "../components/LegalLinks";
import AuthCard, { Divider, FormError, GoogleButton, field, label, primary } from "../components/auth/AuthCard";
import { authError } from "../components/auth/authError";

export default function SignUp() {
  const { signup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(fn) {
    setError("");
    setBusy(true);
    try {
      await fn();
      navigate("/", { replace: true });
    } catch (err) {
      setError(authError(err));
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("The two passwords don't match. Type them again.");
      return;
    }
    run(() => signup(email, password, name));
  }

  return (
    <AuthCard title="Create your account" subtitle="Free to start. Pick a framework and work through your problem.">
      <FormError>{error}</FormError>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className={label} htmlFor="name">Your name</label>
          <input id="name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </div>
        <div>
          <label className={label} htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className={field} />
        </div>
        <div>
          <label className={label} htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="password-hint" className={field} />
          <p id="password-hint" className="mt-1 text-xs text-ink-3">At least 8 characters.</p>
        </div>
        <div>
          <label className={label} htmlFor="confirm-password">Confirm password</label>
          <input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={field} />
        </div>
        <button type="submit" disabled={busy} className={primary}>
          {busy ? "Creating account…" : "Create account"}
        </button>
        <TermsNotice />
      </form>

      <Divider />
      <GoogleButton onClick={() => run(loginWithGoogle)} disabled={busy} />
      <div className="mt-3">
        <TermsNotice action="continuing with Google" />
      </div>

      <p className="mt-7 text-center text-sm text-ink-2">
        Already have an account?{" "}
        <Link to="/signin" className="font-semibold text-accent hover:underline">Sign in</Link>
      </p>
    </AuthCard>
  );
}
