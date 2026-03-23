import type { Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { adminRolesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import type { User } from "@workspace/db/schema";

type AdminRole = "super_admin" | "editor" | "viewer";

async function getAdminRole(userId: number): Promise<AdminRole | null> {
  const [row] = await db
    .select({ role: adminRolesTable.role })
    .from(adminRolesTable)
    .where(eq(adminRolesTable.userId, userId));
  return (row?.role as AdminRole) ?? null;
}

export function isAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  getAdminRole(user.id).then((role) => {
    if (!role) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    (req as Request & { adminRole: AdminRole }).adminRole = role;
    next();
  }).catch(() => {
    res.status(500).json({ error: "Internal error" });
  });
}

export function isSuperAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  getAdminRole(user.id).then((role) => {
    if (role !== "super_admin") {
      res.status(403).json({ error: "Super admin access required" });
      return;
    }
    (req as Request & { adminRole: AdminRole }).adminRole = role;
    next();
  }).catch(() => {
    res.status(500).json({ error: "Internal error" });
  });
}

export function canEdit(req: Request, res: Response, next: NextFunction): void {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  getAdminRole(user.id).then((role) => {
    if (role !== "super_admin" && role !== "editor") {
      res.status(403).json({ error: "Editor access required" });
      return;
    }
    (req as Request & { adminRole: AdminRole }).adminRole = role;
    next();
  }).catch(() => {
    res.status(500).json({ error: "Internal error" });
  });
}
