import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, homeFor, useAuth } from "./auth";
import Layout, { RequireRole } from "./Layout";
import Login from "./pages/Login";
import Users from "./pages/Users";
import Placeholder from "./pages/Placeholder";

function Home() {
  const { session } = useAuth();
  return <Navigate to={session ? homeFor[session.user.role] : "/login"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          {/* Login and access (Nityam) */}
          <Route path="/users" element={<RequireRole roles={["ADMIN"]}><Users /></RequireRole>} />
          {/* Teammates: replace each Placeholder with your screen */}
          <Route path="/counter" element={<RequireRole roles={["CASHIER", "MANAGER"]}><Placeholder title="Counter order" owner="ordering" /></RequireRole>} />
          <Route path="/bar" element={<RequireRole roles={["BARISTA", "HEAD_BARISTA", "MANAGER"]}><Placeholder title="Bar screen" owner="screens" /></RequireRole>} />
          <Route path="/kitchen" element={<RequireRole roles={["KITCHEN", "MANAGER"]}><Placeholder title="Kitchen screen" owner="screens" /></RequireRole>} />
          <Route path="/reports" element={<RequireRole roles={["ADMIN", "MANAGER", "VIEWER"]}><Placeholder title="Day summary" owner="reports" /></RequireRole>} />
        </Route>
        <Route path="*" element={<Home />} />
      </Routes>
    </AuthProvider>
  );
}
