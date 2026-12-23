// One place that talks to the server. Every teammate's screens should use apiFetch.
const KEY = "tableturn.session";

export type Role = "ADMIN" | "MANAGER" | "CASHIER" | "BARISTA" | "KITCHEN" | "HEAD_BARISTA" | "VIEWER";
export type SessionUser = { id: string; username: string; role: Role; outletId: string | null };
export type Session = { token: string; user: SessionUser };

export function loadSession(): Session | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; }
}
export function saveSession(s: Session | null) {
  try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = loadSession()?.token;
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // The server no longer accepts this token: sign the person out
    if (res.status === 401 && token) { saveSession(null); window.location.assign("/login"); }
    throw new ApiError(res.status, data.error ?? "Something went wrong. Try again.");
  }
  return data as T;
}
