import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  conversationsTable,
  messagesTable,
  tasksTable,
  adminRolesTable,
  pagesTable,
  pageVersionsTable,
  pageComponentsTable,
  siteSettingsTable,
  announcementsTable,
  moderationFlagsTable,
} from "@workspace/db/schema";
import { eq, desc, ilike, count, sql, and, gte, lte, inArray } from "drizzle-orm";
import { isAdmin, isSuperAdmin, canEdit } from "../middlewares/admin";
import type { User } from "@workspace/db/schema";

const router: IRouter = Router();

router.get("/admin/me", isAdmin, async (req, res): Promise<void> => {
  const user = req.user as User;
  const [role] = await db
    .select({ role: adminRolesTable.role })
    .from(adminRolesTable)
    .where(eq(adminRolesTable.userId, user.id));
  res.json({ role: role?.role ?? null });
});

router.get("/admin/stats", isAdmin, async (req, res): Promise<void> => {
  try {
    const adminRole = (req as typeof req & { adminRole?: string }).adminRole ?? "viewer";
    const [totalUsers] = await db.select({ count: count() }).from(usersTable);
    const [subscribers] = await db
      .select({ count: count() })
      .from(usersTable)
      .where(eq(usersTable.plan, "supersurge"));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [convsToday] = await db
      .select({ count: count() })
      .from(conversationsTable)
      .where(gte(conversationsTable.createdAt, today));

    const [tasksRun] = await db.select({ count: count() }).from(tasksTable);

    const [totalMessages] = await db.select({ count: count() }).from(messagesTable);

    const subscriberCount = Number(subscribers?.count ?? 0);
    const base = {
      totalUsers: totalUsers?.count ?? 0,
      subscribers: subscriberCount,
      conversationsToday: convsToday?.count ?? 0,
      tasksRun: tasksRun?.count ?? 0,
      totalMessages: totalMessages?.count ?? 0,
      systemHealth: { api: "ok", db: "ok" },
    };

    if (adminRole === "super_admin") {
      const pricePerMonth = 20;
      const estimatedMrr = subscriberCount * pricePerMonth;
      const estimatedArr = estimatedMrr * 12;
      res.json({ ...base, estimatedMrr, estimatedArr });
    } else {
      res.json(base);
    }
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

router.get("/admin/users", isSuperAdmin, async (req, res): Promise<void> => {
  try {
    const search = (req.query.search as string) ?? "";
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = 20;
    const offset = (page - 1) * limit;

    let baseQuery = db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        displayName: usersTable.displayName,
        avatarUrl: usersTable.avatarUrl,
        plan: usersTable.plan,
        createdAt: usersTable.createdAt,
        lastActiveAt: usersTable.lastActiveAt,
      })
      .from(usersTable)
      .$dynamic();

    if (search) {
      baseQuery = baseQuery.where(
        sql`${usersTable.email} ILIKE ${"%" + search + "%"} OR ${usersTable.displayName} ILIKE ${"%" + search + "%"}`
      );
    }

    const users = await baseQuery.orderBy(desc(usersTable.createdAt)).limit(limit).offset(offset);

    const [total] = await db.select({ count: count() }).from(usersTable);

    const userIds = users.map((u) => u.id);
    const roles = userIds.length > 0
      ? await db
          .select({ userId: adminRolesTable.userId, role: adminRolesTable.role })
          .from(adminRolesTable)
          .where(inArray(adminRolesTable.userId, userIds))
      : [];
    const roleMap = new Map(roles.map((r) => [r.userId, r.role]));

    res.json({
      users: users.map((u) => ({ ...u, role: roleMap.get(u.id) ?? null })),
      total: total?.count ?? 0,
      page,
      pages: Math.ceil((total?.count ?? 0) / limit),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

router.get("/admin/users/:id", isSuperAdmin, async (req, res): Promise<void> => {
  const userId = parseInt(String(req.params.id));
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  const [role] = await db.select({ role: adminRolesTable.role }).from(adminRolesTable).where(eq(adminRolesTable.userId, userId));
  const [convCount] = await db.select({ count: count() }).from(conversationsTable).where(eq(conversationsTable.userId, userId));
  res.json({ ...user, role: role?.role ?? null, conversationCount: convCount?.count ?? 0 });
});

router.patch("/admin/users/:id", isSuperAdmin, async (req, res): Promise<void> => {
  const userId = parseInt(String(req.params.id));
  const { displayName, plan } = req.body;
  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (displayName) updates.displayName = displayName;
  if (plan) updates.plan = plan;
  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "No updates provided" }); return; }
  await db.update(usersTable).set(updates).where(eq(usersTable.id, userId));
  res.json({ success: true });
});

router.post("/admin/users/:id/role", isSuperAdmin, async (req, res): Promise<void> => {
  const userId = parseInt(String(req.params.id));
  const actor = req.user as User;
  const { role } = req.body;
  const validRoles = ["none", "super_admin", "editor", "viewer"];
  if (!validRoles.includes(role)) {
    res.status(400).json({ error: "Invalid role" }); return;
  }
  await db.delete(adminRolesTable).where(eq(adminRolesTable.userId, userId));
  if (role !== "none") {
    await db.insert(adminRolesTable).values({ userId, role, grantedBy: actor.id });
  }
  res.json({ success: true });
});

router.post("/admin/users/:id/ban", isSuperAdmin, async (req, res): Promise<void> => {
  const userId = parseInt(String(req.params.id));
  const { banned } = req.body;
  await db.update(usersTable)
    .set({ plan: banned ? "banned" : "free" })
    .where(eq(usersTable.id, userId));
  res.json({ success: true });
});

router.post("/admin/pages", canEdit, async (req, res): Promise<void> => {
  const user = req.user as User;
  const { slug: rawSlug, title, description } = req.body;
  if (!rawSlug || !title) { res.status(400).json({ error: "slug and title are required" }); return; }
  const slug = String(rawSlug).replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase().replace(/\s+/g, "-");
  if (!slug) { res.status(400).json({ error: "slug must not be empty after normalization" }); return; }
  const [existing] = await db.select().from(pagesTable).where(eq(pagesTable.slug, slug));
  if (existing) { res.status(409).json({ error: "Page with this slug already exists" }); return; }
  const [page] = await db.insert(pagesTable).values({ slug, title, description: description ?? "" }).returning();
  res.status(201).json(page);
});

router.patch("/admin/pages/:id/settings", canEdit, async (req, res): Promise<void> => {
  const pageId = parseInt(String(req.params.id));
  const { title, description, ogImageUrl, isIndexed } = req.body;
  const update: Partial<typeof pagesTable.$inferInsert> = {};
  if (title !== undefined) update.title = title;
  if (description !== undefined) update.description = description;
  if (ogImageUrl !== undefined) update.ogImageUrl = ogImageUrl;
  if (isIndexed !== undefined) update.isIndexed = isIndexed;
  const [page] = await db.update(pagesTable).set(update).where(eq(pagesTable.id, pageId)).returning();
  if (!page) { res.status(404).json({ error: "Page not found" }); return; }
  res.json(page);
});

router.get("/admin/pages", canEdit, async (_req, res): Promise<void> => {
  const pages = await db.select().from(pagesTable).orderBy(pagesTable.slug);
  const versions = await db
    .select({ pageId: pageVersionsTable.pageId, status: pageVersionsTable.status, createdAt: pageVersionsTable.createdAt })
    .from(pageVersionsTable)
    .orderBy(desc(pageVersionsTable.createdAt));
  const latestByPage = new Map<number, { status: string; createdAt: Date }>();
  for (const v of versions) {
    if (!latestByPage.has(v.pageId)) latestByPage.set(v.pageId, { status: v.status, createdAt: v.createdAt });
  }
  res.json(pages.map((p) => ({ ...p, latestVersion: latestByPage.get(p.id) ?? null })));
});

router.get("/admin/pages/:id", canEdit, async (req, res): Promise<void> => {
  const pageId = parseInt(String(req.params.id));
  const [page] = await db.select().from(pagesTable).where(eq(pagesTable.id, pageId));
  if (!page) { res.status(404).json({ error: "Page not found" }); return; }
  const versions = await db.select().from(pageVersionsTable)
    .where(eq(pageVersionsTable.pageId, pageId))
    .orderBy(desc(pageVersionsTable.createdAt))
    .limit(1);
  const latest = versions[0];
  let components: typeof pageComponentsTable.$inferSelect[] = [];
  if (latest) {
    components = await db.select().from(pageComponentsTable)
      .where(eq(pageComponentsTable.pageVersionId, latest.id))
      .orderBy(pageComponentsTable.sortOrder);
  }
  res.json({ ...page, version: latest ?? null, components });
});

router.get("/admin/pages/:id/versions", canEdit, async (req, res): Promise<void> => {
  const pageId = parseInt(String(req.params.id));
  const versions = await db
    .select({
      id: pageVersionsTable.id,
      pageId: pageVersionsTable.pageId,
      status: pageVersionsTable.status,
      createdAt: pageVersionsTable.createdAt,
      publishAt: pageVersionsTable.publishAt,
      publishedBy: pageVersionsTable.publishedBy,
      publisherName: usersTable.displayName,
      publisherEmail: usersTable.email,
    })
    .from(pageVersionsTable)
    .leftJoin(usersTable, eq(pageVersionsTable.publishedBy, usersTable.id))
    .where(eq(pageVersionsTable.pageId, pageId))
    .orderBy(desc(pageVersionsTable.createdAt))
    .limit(20);
  res.json(versions);
});

router.post("/admin/pages/:id/draft", canEdit, async (req, res): Promise<void> => {
  const pageId = parseInt(String(req.params.id));
  const user = req.user as User;
  const { components } = req.body as { components: Array<{ componentType: string; sortOrder: number; propsJson: Record<string, unknown> }> };
  const [version] = await db.insert(pageVersionsTable).values({
    pageId,
    contentJson: components,
    status: "draft",
    publishedBy: user.id,
  }).returning();
  if (components?.length > 0) {
    await db.insert(pageComponentsTable).values(
      components.map((c, i) => ({
        pageVersionId: version.id,
        componentType: c.componentType,
        sortOrder: c.sortOrder ?? i,
        propsJson: c.propsJson ?? {},
      }))
    );
  }
  res.json({ success: true, versionId: version.id });
});

router.post("/admin/pages/:id/publish", canEdit, async (req, res): Promise<void> => {
  const pageId = parseInt(String(req.params.id));
  const user = req.user as User;
  const { components, scheduledAt } = req.body as { components: Array<{ componentType: string; sortOrder: number; propsJson: Record<string, unknown> }>; scheduledAt?: string };
  const status = scheduledAt ? "scheduled" : "published";
  if (!scheduledAt) {
    await db.update(pageVersionsTable)
      .set({ status: "archived" })
      .where(and(eq(pageVersionsTable.pageId, pageId), eq(pageVersionsTable.status, "published")));
  }
  const [version] = await db.insert(pageVersionsTable).values({
    pageId,
    contentJson: components ?? [],
    status,
    publishAt: scheduledAt ? new Date(scheduledAt) : null,
    publishedBy: user.id,
  }).returning();
  if (components?.length > 0) {
    await db.insert(pageComponentsTable).values(
      components.map((c, i) => ({
        pageVersionId: version.id,
        componentType: c.componentType,
        sortOrder: c.sortOrder ?? i,
        propsJson: c.propsJson ?? {},
      }))
    );
  }
  res.json({ success: true, versionId: version.id, status });
});

router.post("/admin/pages/:id/rollback/:versionId", canEdit, async (req, res): Promise<void> => {
  const pageId = parseInt(String(req.params.id));
  const versionId = parseInt(String(req.params.versionId));
  const [version] = await db.select().from(pageVersionsTable).where(eq(pageVersionsTable.id, versionId));
  if (!version) { res.status(404).json({ error: "Version not found" }); return; }
  if (version.pageId !== pageId) { res.status(400).json({ error: "Version does not belong to this page" }); return; }
  const components = await db.select().from(pageComponentsTable).where(eq(pageComponentsTable.pageVersionId, versionId));
  const user = req.user as User;
  await db.update(pageVersionsTable)
    .set({ status: "archived" })
    .where(and(eq(pageVersionsTable.pageId, pageId), eq(pageVersionsTable.status, "published")));
  const [newVersion] = await db.insert(pageVersionsTable).values({
    pageId: version.pageId,
    contentJson: version.contentJson,
    status: "published",
    publishedBy: user.id,
  }).returning();
  if (components.length > 0) {
    await db.insert(pageComponentsTable).values(
      components.map((c) => ({
        pageVersionId: newVersion.id,
        componentType: c.componentType,
        sortOrder: c.sortOrder,
        propsJson: c.propsJson as Record<string, unknown>,
      }))
    );
  }
  res.json({ success: true });
});

router.get("/admin/settings/design", isAdmin, async (_req, res): Promise<void> => {
  const settings = await db.select().from(siteSettingsTable);
  const result: Record<string, string> = {};
  for (const s of settings) result[s.key] = s.value;
  res.json(result);
});

router.post("/admin/settings/design", canEdit, async (req, res): Promise<void> => {
  const user = req.user as User;
  const updates = req.body as Record<string, string>;
  for (const [key, value] of Object.entries(updates)) {
    await db.insert(siteSettingsTable)
      .values({ key, value, updatedBy: user.id, updatedAt: new Date() })
      .onConflictDoUpdate({ target: siteSettingsTable.key, set: { value, updatedBy: user.id, updatedAt: new Date() } });
  }
  res.json({ success: true });
});

router.get("/admin/announcements", isAdmin, async (_req, res): Promise<void> => {
  const announcements = await db.select().from(announcementsTable).orderBy(desc(announcementsTable.createdAt));
  res.json(announcements);
});

router.post("/admin/announcements", canEdit, async (req, res): Promise<void> => {
  const user = req.user as User;
  const { title, body, type, isActive, startAt, endAt } = req.body;
  const [ann] = await db.insert(announcementsTable).values({
    title, body, type: type ?? "info", isActive: isActive ?? true,
    startAt: startAt ? new Date(startAt) : null,
    endAt: endAt ? new Date(endAt) : null,
    createdBy: user.id,
  }).returning();
  res.json(ann);
});

router.patch("/admin/announcements/:id", canEdit, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id));
  const { title, body, type, isActive, startAt, endAt } = req.body;
  const updates: Partial<typeof announcementsTable.$inferInsert> = {};
  if (title !== undefined) updates.title = title;
  if (body !== undefined) updates.body = body;
  if (type !== undefined) updates.type = type;
  if (isActive !== undefined) updates.isActive = isActive;
  if (startAt !== undefined) updates.startAt = startAt ? new Date(startAt) : null;
  if (endAt !== undefined) updates.endAt = endAt ? new Date(endAt) : null;
  await db.update(announcementsTable).set(updates).where(eq(announcementsTable.id, id));
  res.json({ success: true });
});

router.delete("/admin/announcements/:id", isSuperAdmin, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id));
  await db.delete(announcementsTable).where(eq(announcementsTable.id, id));
  res.json({ success: true });
});

router.get("/admin/moderation/flags", canEdit, async (req, res): Promise<void> => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = 20;
  const offset = (page - 1) * limit;
  const flags = await db
    .select({
      id: moderationFlagsTable.id,
      conversationId: moderationFlagsTable.conversationId,
      reason: moderationFlagsTable.reason,
      status: moderationFlagsTable.status,
      createdAt: moderationFlagsTable.createdAt,
      flaggedByUserId: moderationFlagsTable.flaggedByUserId,
      conversationTitle: conversationsTable.title,
    })
    .from(moderationFlagsTable)
    .leftJoin(conversationsTable, eq(moderationFlagsTable.conversationId, conversationsTable.id))
    .orderBy(desc(moderationFlagsTable.createdAt))
    .limit(limit)
    .offset(offset);
  const [total] = await db.select({ count: count() }).from(moderationFlagsTable);
  res.json({ flags, total: total?.count ?? 0, page, pages: Math.ceil((total?.count ?? 0) / limit) });
});

router.post("/admin/moderation/flags/:id/action", isSuperAdmin, async (req, res): Promise<void> => {
  const flagId = parseInt(String(req.params.id));
  const { action } = req.body;
  if (action === "dismiss") {
    await db.update(moderationFlagsTable).set({ status: "dismissed" }).where(eq(moderationFlagsTable.id, flagId));
  } else if (action === "delete_conversation") {
    const [flag] = await db.select().from(moderationFlagsTable).where(eq(moderationFlagsTable.id, flagId));
    if (flag) await db.delete(conversationsTable).where(eq(conversationsTable.id, flag.conversationId));
    await db.update(moderationFlagsTable).set({ status: "actioned" }).where(eq(moderationFlagsTable.id, flagId));
  } else if (action === "warn_user") {
    await db.update(moderationFlagsTable).set({ status: "actioned" }).where(eq(moderationFlagsTable.id, flagId));
  } else if (action === "ban_user") {
    const [flag] = await db.select({ conversationId: moderationFlagsTable.conversationId }).from(moderationFlagsTable).where(eq(moderationFlagsTable.id, flagId));
    if (flag) {
      const [conv] = await db.select({ userId: conversationsTable.userId }).from(conversationsTable).where(eq(conversationsTable.id, flag.conversationId));
      if (conv) await db.update(usersTable).set({ plan: "banned" }).where(eq(usersTable.id, conv.userId));
    }
    await db.update(moderationFlagsTable).set({ status: "actioned" }).where(eq(moderationFlagsTable.id, flagId));
  }
  res.json({ success: true });
});

router.get("/admin/analytics/models", isAdmin, async (_req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT COALESCE(model, 'unknown') as model, COUNT(*) as count
    FROM messages
    WHERE role = 'assistant'
    GROUP BY model
    ORDER BY count DESC
  `);
  res.json(result.rows);
});

router.get("/admin/analytics/users", isAdmin, async (_req, res): Promise<void> => {
  const days = 30;
  const start = new Date();
  start.setDate(start.getDate() - days);
  const result = await db.execute(sql`
    SELECT DATE(created_at) as date, COUNT(*) as signups
    FROM users
    WHERE created_at >= ${start}
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `);
  res.json(result.rows);
});

router.get("/admin/analytics/conversations", isAdmin, async (_req, res): Promise<void> => {
  const days = 7;
  const start = new Date();
  start.setDate(start.getDate() - days);
  const result = await db.execute(sql`
    SELECT DATE(created_at) as date, COUNT(*) as count
    FROM conversations
    WHERE created_at >= ${start}
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `);
  res.json(result.rows);
});

router.get("/admin/analytics/tasks", isAdmin, async (_req, res): Promise<void> => {
  const days = 14;
  const start = new Date();
  start.setDate(start.getDate() - days);
  const result = await db.execute(sql`
    SELECT DATE(created_at) as date, COUNT(*) as count
    FROM tasks
    WHERE created_at >= ${start}
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `);
  res.json(result.rows);
});

router.get("/admin/analytics/subscriptions", isAdmin, async (_req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT DATE(created_at) as date, COUNT(*) FILTER (WHERE plan = 'supersurge') as subscribers
    FROM users
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `);
  res.json(result.rows);
});

router.get("/admin/analytics/model-time", isAdmin, async (_req, res): Promise<void> => {
  const days = 14;
  const start = new Date();
  start.setDate(start.getDate() - days);
  const result = await db.execute(sql`
    SELECT DATE(created_at) as date, COALESCE(model, 'unknown') as model, COUNT(*) as count
    FROM messages
    WHERE role = 'assistant' AND created_at >= ${start}
    GROUP BY DATE(created_at), model
    ORDER BY date ASC, count DESC
  `);
  res.json(result.rows);
});

router.get("/admin/analytics/top-prompts", isAdmin, async (_req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT content, LENGTH(content) as length, created_at
    FROM messages
    WHERE role = 'user' AND content IS NOT NULL AND TRIM(content) != ''
    ORDER BY LENGTH(content) DESC
    LIMIT 10
  `);
  res.json(result.rows);
});

router.get("/admin/analytics/dau", isAdmin, async (_req, res): Promise<void> => {
  const days = 30;
  const start = new Date();
  start.setDate(start.getDate() - days);
  const result = await db.execute(sql`
    SELECT DATE(last_active_at) as date, COUNT(*) as dau
    FROM users
    WHERE last_active_at IS NOT NULL AND last_active_at >= ${start}
    GROUP BY DATE(last_active_at)
    ORDER BY date ASC
  `);
  res.json(result.rows);
});

router.get("/admin/platform-stats", isAdmin, async (_req, res): Promise<void> => {
  try {
    const [totalUsers] = await db.select({ count: count() }).from(usersTable);
    const [totalMessages] = await db.select({ count: count() }).from(messagesTable);
    const [totalConvs] = await db.select({ count: count() }).from(conversationsTable);
    const [totalTasks] = await db.select({ count: count() }).from(tasksTable);
    res.json({
      users: Number(totalUsers?.count ?? 0),
      messages: Number(totalMessages?.count ?? 0),
      conversations: Number(totalConvs?.count ?? 0),
      tasks: Number(totalTasks?.count ?? 0),
    });
  } catch {
    res.status(500).json({ error: "Failed" });
  }
});

export default router;
