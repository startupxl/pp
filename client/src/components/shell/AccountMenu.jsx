import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../Icon";
import { useAuth } from "../../AuthContext";

export function initials(user) {
  const source = user?.displayName || user?.email || "";
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function AccountMenu({ collapsed }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  async function signOut() {
    setOpen(false);
    await logout();
    navigate("/signin", { replace: true });
  }

  const item = "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink hover:bg-bg-soft";
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={collapsed ? "Account" : undefined}
        className={`flex w-full items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-sm font-medium text-ink-2 hover:bg-bg-soft ${collapsed ? "justify-center" : ""}`}
      >
        <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full bg-accent-tint text-xs font-semibold text-accent">
          {user?.photoURL ? <img src={user.photoURL} alt="" className="h-full w-full object-cover" /> : initials(user)}
        </span>
        {!collapsed && <span className="truncate">Account</span>}
      </button>
      {open && (
        <div role="menu" className="absolute bottom-full left-0 z-40 mb-2 w-60 overflow-hidden rounded-[10px] border border-line bg-bg py-1 shadow-[var(--shadow-card)]">
          <div className="border-b border-line px-3 py-2">
            <p className="truncate text-sm font-semibold text-ink">{user?.displayName || "Your account"}</p>
            <p className="truncate text-xs text-ink-3">{user?.email}</p>
          </div>
          <Link role="menuitem" to="/billing" onClick={() => setOpen(false)} className={item}>
            <Icon name="workspace_premium" className="text-[18px] text-ink-3" />Plan and billing
          </Link>
          <Link role="menuitem" to="/account" onClick={() => setOpen(false)} className={item}>
            <Icon name="manage_accounts" className="text-[18px] text-ink-3" />Account and privacy
          </Link>
          <button role="menuitem" type="button" onClick={signOut} className={item}>
            <Icon name="logout" className="text-[18px] text-ink-3" />Sign out
          </button>
        </div>
      )}
    </div>
  );
}
