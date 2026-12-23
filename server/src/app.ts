import express, { type ErrorRequestHandler } from "express";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "./db";
import { signToken, requireAuth, requireRole, findOutletFor } from "./auth";

export const app = express();
app.set("trust proxy", 1); // Render sits behind a proxy
app.use(express.json());

app.get("/api/v1/health", (_req, res) => { res.json({ status: "ok" }); });

const credentials = z.object({ username: z.string().min(1), password: z.string().min(1) });
// Used when the username does not exist, so both failures take similar time
const dummyHash = bcrypt.hashSync("not-a-real-password", 12);
// Counts failed tries only, because a whole cafe shares one IP address
const loginLimit = rateLimit({ windowMs: 15 * 60_000, limit: 30, skipSuccessfulRequests: true });

app.post("/api/v1/auth/login", loginLimit, async (req, res) => {
  const body = credentials.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Username and password are required" });
  const user = await db.user.findUnique({ where: { username: body.data.username } });
  const ok = await bcrypt.compare(body.data.password, user?.passwordHash ?? dummyHash);
  if (!user || !ok || !user.isActive) return res.status(401).json({ error: "Wrong username or password" });
  res.json({ token: signToken(user), user: { id: user.id, username: user.username, role: user.role, outletId: user.outletId } });
});


app.get("/api/v1/outlets", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const outlets = await db.outlet.findMany({
    where: { companyId: req.user!.companyId, isActive: true }, select: { id: true, name: true },
  });
  res.json(outlets);
});

app.get("/api/v1/users", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const users = await db.user.findMany({
    where: { companyId: req.user!.companyId },
    select: { id: true, username: true, role: true, isActive: true, outlet: { select: { name: true } } },
    orderBy: { username: "asc" },
  });
  res.json(users);
});

const newUser = z.object({
  username: z.string().min(3),
  password: z.string().min(8),
  role: z.enum(["ADMIN", "MANAGER", "CASHIER", "BARISTA", "KITCHEN", "HEAD_BARISTA", "VIEWER"]),
  outletId: z.string().optional(),
});
const groupRoles = ["ADMIN", "HEAD_BARISTA", "VIEWER"];

app.post("/api/v1/users", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const body = newUser.safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: "Invalid user details" });
  const { password, ...data } = body.data;
  if (groupRoles.includes(data.role) === Boolean(data.outletId))
    return res.status(400).json({ error: "This role and cafe do not match" });
  if (data.outletId && !(await findOutletFor(req.user!, data.outletId)))
    return res.status(404).json({ error: "Not found" });
  if (await db.user.findUnique({ where: { username: data.username } }))
    return res.status(409).json({ error: "Username is taken" });
  const user = await db.user.create({
    data: { ...data, companyId: req.user!.companyId, passwordHash: await bcrypt.hash(password, 12) },
  });
  res.status(201).json({ id: user.id });
});

app.post("/api/v1/users/:id/deactivate", requireAuth, requireRole("ADMIN"), async (req, res) => {
  const id = String(req.params.id);
  if (id === req.user!.id) return res.status(400).json({ error: "You cannot switch yourself off" });
  const { count } = await db.user.updateMany({
    where: { id, companyId: req.user!.companyId }, // another company's user is never matched
    data: { isActive: false },
  });
  if (!count) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(err.status ?? 500).json({ error: "Request failed" });
};
app.use(onError);
