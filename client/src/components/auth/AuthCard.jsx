import { LegalFooter } from "../LegalLinks";

export const field =
  "w-full rounded-[10px] border border-line-2 bg-bg px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-3 transition-[border-color,box-shadow] focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-tint)] focus:outline-none";
export const label = "mb-1.5 block text-sm font-medium text-ink";
export const primary =
  "w-full rounded-[10px] bg-accent px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-60";

/** Centered card on the soft background with the marketing site's glow and brand mark. */
export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-bg-soft px-4 py-10">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-260px] h-[560px] w-[900px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
        style={{ background: "radial-gradient(closest-side, var(--color-glow-1), transparent), radial-gradient(closest-side at 80% 60%, var(--color-glow-2), transparent)" }}
      />
      <main className="relative w-full max-w-[420px]">
        <div className="rounded-[22px] border border-line bg-bg p-7 shadow-[var(--shadow-lift)] md:p-9">
          <div className="mb-7 text-center">
            <span role="img" aria-label="Principle Pitch" className="mx-auto mb-5 grid h-10 w-10 place-items-center rounded-xl bg-accent text-lg font-extrabold text-white">
              <span aria-hidden="true">P</span>
            </span>
            <h1 className="text-2xl font-bold tracking-[-0.02em] text-ink">{title}</h1>
            {subtitle && <p className="mt-1.5 text-[15px] text-ink-2">{subtitle}</p>}
          </div>
          {children}
        </div>
        <LegalFooter />
      </main>
    </div>
  );
}

export function Divider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-ink-3">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function GoogleButton({ onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-3 rounded-[10px] border border-line-2 bg-bg px-4 py-2.5 text-[15px] font-semibold text-ink transition-colors hover:bg-bg-soft disabled:opacity-60"
    >
      <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
        <path fill="#FBBC05" d="M5.27 14.28c-.25-.72-.38-1.49-.38-2.28s.14-1.56.38-2.28V6.63H1.29A11.96 11.96 0 000 12c0 1.94.46 3.77 1.29 5.37l3.98-3.09z" />
        <path fill="#EA4335" d="M12 4.77c1.76 0 3.35.61 4.6 1.79l3.42-3.42C17.94 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.63l3.98 3.09C6.22 6.88 8.87 4.77 12 4.77z" />
      </svg>
      Continue with Google
    </button>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="mb-5 rounded-[10px] border border-[#fecdca] bg-flag-tint px-3.5 py-2.5 text-sm text-flag">
      {children}
    </p>
  );
}
