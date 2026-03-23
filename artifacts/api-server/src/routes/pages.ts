import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  pagesTable,
  pageVersionsTable,
  pageComponentsTable,
  usersTable,
  messagesTable,
  conversationsTable,
} from "@workspace/db/schema";
import { eq, and, count } from "drizzle-orm";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/pages/:slug", async (req, res): Promise<void> => {
  const slug = req.params.slug.replace(/^\/+/, "");
  const [page] = await db.select().from(pagesTable).where(eq(pagesTable.slug, slug));
  if (!page) {
    res.status(404).json({ error: "Page not found" });
    return;
  }
  const [version] = await db
    .select()
    .from(pageVersionsTable)
    .where(and(eq(pageVersionsTable.pageId, page.id), eq(pageVersionsTable.status, "published")))
    .orderBy(desc(pageVersionsTable.createdAt))
    .limit(1);
  if (!version) {
    res.status(404).json({ error: "No published version" });
    return;
  }
  const components = await db
    .select()
    .from(pageComponentsTable)
    .where(eq(pageComponentsTable.pageVersionId, version.id))
    .orderBy(pageComponentsTable.sortOrder);
  res.json({
    id: page.id,
    slug: page.slug,
    title: page.title,
    description: page.description,
    ogImageUrl: page.ogImageUrl,
    isIndexed: page.isIndexed,
    version: {
      id: version.id,
      status: version.status,
      createdAt: version.createdAt,
    },
    components,
  });
});

router.get("/public/platform-stats", async (_req, res): Promise<void> => {
  try {
    const [totalUsers] = await db.select({ count: count() }).from(usersTable);
    const [totalMessages] = await db.select({ count: count() }).from(messagesTable);
    const [totalConvs] = await db.select({ count: count() }).from(conversationsTable);
    res.json({
      users: Number(totalUsers?.count ?? 0),
      messages: Number(totalMessages?.count ?? 0),
      conversations: Number(totalConvs?.count ?? 0),
    });
  } catch {
    res.status(500).json({ error: "Failed" });
  }
});

export default router;
