export const NAV_ITEMS = [
  { label: "Home", to: "/", icon: "home" },
  { label: "Library", to: "/library", icon: "auto_stories" },
  { label: "My work", to: "/work", icon: "folder_open" },
];

export function isActive(pathname, to) {
  return to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
}
