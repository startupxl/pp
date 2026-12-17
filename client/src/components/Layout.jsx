import AppShell from "./shell/AppShell";

/** Every signed-in page renders inside the app shell. */
export default function Layout({ collapsed = false, children }) {
  return <AppShell collapsed={collapsed}>{children}</AppShell>;
}
