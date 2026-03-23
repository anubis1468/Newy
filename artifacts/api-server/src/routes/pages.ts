import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  pagesTable,
  pageVersionsTable,
  pageComponentsTable,
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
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

export default router;
