import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { tasksTable, type User } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const MODEL_MAP: Record<string, string> = {
  auto: "openai",
  fast: "mistral",
  expert: "openai-large",
  heavy: "deepseek-r1",
};

function computeNextRun(schedule: string): Date {
  const now = new Date();
  switch (schedule) {
    case "hourly":
      return new Date(now.getTime() + 60 * 60 * 1000);
    case "daily":
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case "weekly":
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    case "monthly":
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    default:
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
  }
}

function formatTask(t: typeof tasksTable.$inferSelect) {
  return {
    id: t.id,
    userId: t.userId,
    name: t.name,
    prompt: t.prompt,
    schedule: t.schedule,
    model: t.model,
    isActive: t.isActive,
    lastRunAt: t.lastRunAt?.toISOString() ?? null,
    nextRunAt: t.nextRunAt?.toISOString() ?? null,
    lastResult: t.lastResult ?? null,
    notificationsCount: t.notificationsCount,
    notificationType: t.notificationType,
    createdAt: t.createdAt.toISOString(),
  };
}

router.get("/tasks", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  const tasks = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.userId, user.id))
    .orderBy(tasksTable.createdAt);
  res.json(tasks.map(formatTask));
});

router.post("/tasks", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  const { name, prompt, schedule, model = "auto", notificationType = "in-app" } = req.body;
  if (!name || !prompt || !schedule) {
    res.status(400).json({ error: "name, prompt, and schedule are required" });
    return;
  }
  const PAID_MODELS = ["expert", "heavy"];
  if (PAID_MODELS.includes(model) && user.plan !== "supersurge") {
    res.status(403).json({ error: "Expert and Heavy models require a SuperSurge subscription" });
    return;
  }
  const nextRunAt = computeNextRun(schedule);
  const [task] = await db
    .insert(tasksTable)
    .values({
      userId: user.id,
      name,
      prompt,
      schedule,
      model,
      notificationType,
      isActive: true,
      nextRunAt,
    })
    .returning();
  res.status(201).json(formatTask(task));
});

router.patch("/tasks/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const updates: Partial<typeof tasksTable.$inferInsert> = {};
  if (req.body.name !== undefined) updates.name = req.body.name;
  if (req.body.prompt !== undefined) updates.prompt = req.body.prompt;
  if (req.body.schedule !== undefined) {
    updates.schedule = req.body.schedule;
    updates.nextRunAt = computeNextRun(req.body.schedule);
  }
  if (req.body.model !== undefined) {
    const PAID_MODELS = ["expert", "heavy"];
    if (PAID_MODELS.includes(req.body.model) && user.plan !== "supersurge") {
      res.status(403).json({ error: "Expert and Heavy models require a SuperSurge subscription" });
      return;
    }
    updates.model = req.body.model;
  }
  if (req.body.isActive !== undefined) updates.isActive = req.body.isActive;
  if (req.body.notificationType !== undefined) updates.notificationType = req.body.notificationType;

  const [task] = await db
    .update(tasksTable)
    .set(updates)
    .where(and(eq(tasksTable.id, id), eq(tasksTable.userId, user.id)))
    .returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.json(formatTask(task));
});

router.delete("/tasks/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [deleted] = await db
    .delete(tasksTable)
    .where(and(eq(tasksTable.id, id), eq(tasksTable.userId, user.id)))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/tasks/notifications", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  const tasks = await db
    .select({ notificationsCount: tasksTable.notificationsCount })
    .from(tasksTable)
    .where(eq(tasksTable.userId, user.id));
  const total = tasks.reduce((sum, t) => sum + (t.notificationsCount ?? 0), 0);
  res.json({ count: total });
});

router.post("/tasks/notifications/clear", async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const user = req.user as User;
  await db
    .update(tasksTable)
    .set({ notificationsCount: 0 })
    .where(eq(tasksTable.userId, user.id));
  res.json({ message: "Cleared" });
});

export async function runDueTasks(): Promise<void> {
  try {
    const now = new Date();
    const tasks = await db.select().from(tasksTable).where(eq(tasksTable.isActive, true));
    const dueTasks = tasks.filter(
      (t) => t.nextRunAt && t.nextRunAt <= now
    );

    for (const task of dueTasks) {
      try {
        const pollinationsModel = MODEL_MAP[task.model] ?? "openai";
        const response = await fetch(
          "https://gen.pollinations.ai/v1/chat/completions",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              model: pollinationsModel,
              messages: [{ role: "user", content: task.prompt }],
              stream: false,
            }),
          }
        );
        const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
        const result = data.choices?.[0]?.message?.content ?? "Task completed.";

        await db
          .update(tasksTable)
          .set({
            lastRunAt: now,
            nextRunAt: computeNextRun(task.schedule),
            lastResult: result.slice(0, 500),
            notificationsCount: (task.notificationsCount ?? 0) + 1,
          })
          .where(eq(tasksTable.id, task.id));
      } catch (err) {
        logger.error({ err, taskId: task.id }, "Task execution failed");
      }
    }
  } catch (err) {
    logger.error({ err }, "runDueTasks error");
  }
}

export default router;
