import { Link, useLocation } from "react-router-dom";
import Icon from "../Icon";
import { NAV_ITEMS, isActive } from "./navItems";

const ITEMS = [...NAV_ITEMS, { label: "Account", to: "/account", icon: "account_circle" }];

export default function BottomBar() {
  const { pathname } = useLocation();
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden print:hidden"
    >
      {ITEMS.map((item) => {
        const active = isActive(pathname, item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-accent" : "text-ink-3"}`}
          >
            <Icon name={item.icon} className="text-[22px]" filled={active} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
