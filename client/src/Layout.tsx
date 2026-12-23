import { NavLink, Navigate, Outlet } from "react-router-dom";
import { useAuth, homeFor } from "./auth";
import type { Role } from "./api";

// Which links each role sees. Add your screen's link here.
const nav: { to: string; label: string; roles: Role[] }[] = [
  { to: "/users", label: "Staff", roles: ["ADMIN"] },
  { to: "/counter", label: "Counter", roles: ["CASHIER", "MANAGER"] },
  { to: "/bar", label: "Bar", roles: ["BARISTA", "HEAD_BARISTA", "MANAGER"] },
  { to: "/kitchen", label: "Kitchen", roles: ["KITCHEN", "MANAGER"] },
  { to: "/reports", label: "Reports", roles: ["ADMIN", "MANAGER", "VIEWER"] },
];

// Wrap a route in this to keep other roles out. The server still checks too.
export function RequireRole({ roles, children }: { roles: Role[]; children: JSX.Element }) {
  const { session } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  if (!roles.includes(session.user.role)) return <Navigate to={homeFor[session.user.role]} replace />;
  return children;
}

export default function Layout() {
  const { session, signOut } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  const links = nav.filter((n) => n.roles.includes(session.user.role));
  return (
    <div className="shell">
      <header>
        <strong className="brand">TableTurn</strong>
        <nav aria-label="Main">
          {links.map((l) => <NavLink key={l.to} to={l.to}>{l.label}</NavLink>)}
        </nav>
        <span className="who">{session.user.username}</span>
        <button onClick={signOut}>Sign out</button>
      </header>
      <main><Outlet /></main>
    </div>
  );
}
