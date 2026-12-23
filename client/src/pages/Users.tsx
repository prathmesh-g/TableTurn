import { useEffect, useState, type FormEvent } from "react";
import { apiFetch, type Role } from "../api";

type UserRow = { id: string; username: string; role: Role; isActive: boolean; outlet: { name: string } | null };
type Outlet = { id: string; name: string };

const roles: { value: Role; label: string; group: boolean }[] = [
  { value: "ADMIN", label: "Administrator", group: true },
  { value: "HEAD_BARISTA", label: "Head barista", group: true },
  { value: "VIEWER", label: "Viewer (reports)", group: true },
  { value: "MANAGER", label: "Cafe manager", group: false },
  { value: "CASHIER", label: "Cashier", group: false },
  { value: "BARISTA", label: "Bar screen", group: false },
  { value: "KITCHEN", label: "Kitchen screen", group: false },
];

export default function Users() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ username: "", password: "", role: "CASHIER" as Role, outletId: "" });

  const needsCafe = !roles.find((r) => r.value === form.role)!.group;

  async function load() {
    try {
      const [u, o] = await Promise.all([apiFetch<UserRow[]>("/users"), apiFetch<Outlet[]>("/outlets")]);
      setUsers(u);
      setOutlets(o);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not load staff.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    setMessage("");
    try {
      await apiFetch("/users", {
        method: "POST",
        body: JSON.stringify({ ...form, outletId: needsCafe ? form.outletId : undefined }),
      });
      setForm({ username: "", password: "", role: "CASHIER", outletId: "" });
      setMessage("Staff member added.");
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not add the staff member.");
    }
  }

  async function deactivate(u: UserRow) {
    if (!window.confirm(`Switch off ${u.username}? They will be signed out straight away.`)) return;
    setMessage("");
    try {
      await apiFetch(`/users/${u.id}/deactivate`, { method: "POST" });
      setMessage(`${u.username} is switched off.`);
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not switch them off.");
    }
  }

  return (
    <>
      <h2>Staff</h2>
      {message && <p role="status" className="notice">{message}</p>}

      <form onSubmit={add} className="panel grid">
        <label>Username
          <input
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            minLength={3}
            required
          />
        </label>
        <label>Password
          <input
            type="password"
            placeholder="8 or more characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            minLength={8}
            required
            autoComplete="new-password"
          />
        </label>
        <label>Role
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {roles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </label>
        {needsCafe && (
          <label>Cafe
            <select value={form.outletId} onChange={(e) => setForm({ ...form, outletId: e.target.value })} required>
              <option value="">Choose a cafe</option>
              {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </label>
        )}
        <button className="primary">Add staff member</button>
      </form>

      {loading ? (
        <p className="muted">Loading staff</p>
      ) : users.length === 0 ? (
        <p className="muted">No staff yet. Add the first person above.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Username</th><th>Role</th><th>Cafe</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className={u.isActive ? "" : "off"}>
                  <td>{u.username}</td>
                  <td>{roles.find((r) => r.value === u.role)?.label}</td>
                  <td>{u.outlet?.name ?? "All cafes"}</td>
                  <td>{u.isActive ? "Active" : "Switched off"}</td>
                  <td>{u.isActive && <button onClick={() => deactivate(u)}>Switch off</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}