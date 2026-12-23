import type { Request, Response, NextFunction } from "express";
import type { Role, User } from "@prisma/client";
import jwt from "jsonwebtoken";
import { db } from "./db";

const secret = process.env.JWT_SECRET!;
if (!secret) throw new Error("JWT_SECRET is missing");

declare global {
  namespace Express { interface Request { user?: User } }
}

export function signToken(user: User) {
  // Station screens sign in once a day (R2)
  const isStation = user.role === "BARISTA" || user.role === "KITCHEN";
  return jwt.sign({ sub: user.id }, secret, { expiresIn: isStation ? "20h" : "12h" });
}

// Check 1: signed in and still active
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  let userId: string;
  try {
    const token = req.headers.authorization?.replace("Bearer ", "") ?? "";
    userId = (jwt.verify(token, secret, { algorithms: ["HS256"] }) as { sub: string }).sub;
  } catch {
    return res.status(401).json({ error: "Please sign in" });
  }
  // Read the user on every request, so switching someone off works at once (R4)
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user?.isActive) return res.status(401).json({ error: "Please sign in" });
  req.user = user;
  next();
}

// Check 2: role is allowed
export const requireRole = (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction) =>
    roles.includes(req.user!.role) ? next() : res.status(403).json({ error: "Not allowed" });

// Check 3: the cafe belongs to the user's company, and to their cafe if they have one
export async function findOutletFor(user: User, outletId: string) {
  if (user.outletId && user.outletId !== outletId) return null;
  return db.outlet.findFirst({ where: { id: outletId, companyId: user.companyId } });
}
