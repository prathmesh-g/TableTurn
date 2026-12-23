import { createContext, useContext, useState, type ReactNode } from "react";
import { apiFetch, loadSession, saveSession, type Role, type Session } from "./api";

type AuthValue = {
  session: Session | null;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => void;
};
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession);
  const signIn = async (username: string, password: string) => {
    const s = await apiFetch<Session>("/auth/login", { method: "POST", body: JSON.stringify({ username, password }) });
    saveSession(s);
    setSession(s);
  };
  const signOut = () => { saveSession(null); setSession(null); };
  return <AuthContext.Provider value={{ session, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}

// Where each role lands after signing in. Teammates: point your screen's route here.
export const homeFor: Record<Role, string> = {
  ADMIN: "/users",
  MANAGER: "/reports",
  CASHIER: "/counter",
  BARISTA: "/bar",
  KITCHEN: "/kitchen",
  HEAD_BARISTA: "/bar",
  VIEWER: "/reports",
};
