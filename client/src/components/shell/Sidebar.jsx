import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "../Icon";
import PlanCard from "./PlanCard";
import AccountMenu from "./AccountMenu";
import { NAV_ITEMS, isActive } from "./navItems";
import { loadAllWork, frameworkName } from "../../catalog/work";
import { routeFor } from "../../catalog/routes";

export default function Sidebar({ collapsed, onToggle }) {
  const { pathname } = useLocation();
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    let live = true;
    loadAllWork().then((items) => live && setRecent(items.slice(0, 5)));
    return () => {
      live = false;
    };
  }, []);

  return (
    <aside
      className={`sticky top-0 hidden h-screen flex-col gap-1 border-r border-line bg-bg py-4 md:flex ${collapsed ? "px-2" : "px-3"}`}
    >
      <div className={`flex items-center pb-4 ${collapsed ? "flex-col gap-3" : "justify-between pl-2"}`}>
        <Link to="/" className="flex items-center gap-2.5 font-extrabold tracking-tight text-ink" aria-label={collapsed ? "Principle Pitch home" : undefined}>
          <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-[15px] font-extrabold text-white">P</span>
          {!collapsed && <span>Principle Pitch</span>}
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="grid h-8 w-8 place-items-center rounded-lg text-ink-3 hover:bg-bg-soft hover:text-ink"
        >
          <Icon name={collapsed ? "left_panel_open" : "left_panel_close"} className="text-[20px]" />
        </button>
      </div>

      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              title={collapsed ? item.label : undefined}
              className={`flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-sm font-medium ${collapsed ? "justify-center" : ""} ${
                active ? "bg-accent-tint text-accent" : "text-ink-2 hover:bg-bg-soft hover:text-ink"
              }`}
            >
              <Icon name={item.icon} className="text-[20px]" filled={active} />
              {collapsed ? <span className="sr-only">{item.label}</span> : item.label}
            </Link>
          );
        })}
      </nav>

      {!collapsed && recent.length > 0 && (
        <>
          <h2 id="recent-heading" className="px-2.5 pb-1.5 pt-4 text-xs font-medium text-ink-3">Recent</h2>
          <ul aria-label="Recent" className="flex flex-col">
            {recent.map((item) => (
              <li key={`${item.kind}-${item.id}`}>
                <Link to={routeFor(item)} className="block rounded-lg px-2.5 py-1.5 text-[13px] text-ink hover:bg-bg-soft">
                  <span className="block truncate">{item.title || "Untitled"}</span>
                  <small className="block truncate text-xs text-ink-3">{frameworkName(item)}</small>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-auto flex flex-col gap-2 border-t border-line pt-3">
        <PlanCard collapsed={collapsed} />
        <AccountMenu collapsed={collapsed} />
      </div>
    </aside>
  );
}
