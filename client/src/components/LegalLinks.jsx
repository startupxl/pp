import { LEGAL_LINKS } from "../legal";

const linkClass = "underline underline-offset-2 hover:text-on-surface";

/** "By creating an account, you agree to…" line for the sign-up and Google sign-in buttons. */
export function TermsNotice({ action = "creating an account" }) {
  return (
    <p className="text-xs text-on-surface-variant text-center leading-relaxed">
      By {action}, you agree to our{" "}
      <a href={LEGAL_LINKS.terms} target="_blank" rel="noopener" className={linkClass}>
        Terms of Service
      </a>{" "}
      and confirm you&apos;ve read our{" "}
      <a href={LEGAL_LINKS.privacy} target="_blank" rel="noopener" className={linkClass}>
        Privacy Policy
      </a>
      . You must be 18 or older.
    </p>
  );
}

/** Small footer row with the policy links, for signed-in pages and the auth screens. */
export function LegalFooter() {
  const items = [
    ["Terms", LEGAL_LINKS.terms],
    ["Privacy", LEGAL_LINKS.privacy],
    ["Refunds", LEGAL_LINKS.refunds],
    ["Cookies", LEGAL_LINKS.cookies],
    ["Contact", LEGAL_LINKS.contact],
  ];
  return (
    <footer className="mt-8 text-center text-outline text-xs">
      <nav aria-label="Legal" className="flex flex-wrap justify-center gap-x-4 gap-y-2 mb-2">
        {items.map(([label, href]) => (
          <a key={label} href={href} target="_blank" rel="noopener" className={linkClass}>
            {label}
          </a>
        ))}
      </nav>
      <span>© {new Date().getFullYear()} Principle Pitch. All rights reserved.</span>
    </footer>
  );
}
