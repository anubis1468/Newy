import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  conversationsTable,
  messagesTable,
  usersTable,
  moderationFlagsTable,
  type User,
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import type { Request, Response } from "express";

const router: IRouter = Router();

const MODEL_MAP: Record<string, string> = {
  auto: "openai",
  fast: "mistral",
  expert: "openai-large",
  heavy: "deepseek-r1",
};

async function streamPollinationsChat(
  messages: Array<{ role: string; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }>,
  model: string,
  res: Response
): Promise<string> {
  const pollinationsModel = MODEL_MAP[model] ?? "openai";

  const response = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: pollinationsModel,
      messages,
      stream: true,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Pollinations API error: ${response.status} - ${body.slice(0, 200)}`);
  }

  if (!response.body) {
    throw new Error("No response body from Pollinations");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullContent = "";
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith("data:")) continue;

      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") continue;

      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          fullContent += delta;
          res.write(`data: ${JSON.stringify({ content: delta })}\n\n`);
        }
      } catch {
        // Skip malformed chunks
      }
    }
  }

  return fullContent;
}

router.post("/conversations/:id/messages", async (req: Request, res: Response): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const user = req.user as User;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const convId = parseInt(rawId, 10);
  if (isNaN(convId)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(
      and(
        eq(conversationsTable.id, convId),
        eq(conversationsTable.userId, user.id)
      )
    );

  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const {
    content,
    model = "auto",
    attachmentText,
    attachmentImageBase64,
    isPrivate,
  } = req.body;

  if (!content) {
    res.status(400).json({ error: "Content is required" });
    return;
  }

  const PAID_MODELS = ["expert", "heavy"];
  if (PAID_MODELS.includes(model) && user.plan !== "supersurge") {
    res.status(403).json({ error: "Expert and Heavy models require a SuperSurge subscription" });
    return;
  }

  const userData = await db
    .select({ persona: usersTable.persona })
    .from(usersTable)
    .where(eq(usersTable.id, user.id));
  const persona = userData[0]?.persona;

  const existingMessages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, convId))
    .orderBy(messagesTable.createdAt);

  const hasAttachment = Boolean(attachmentText || attachmentImageBase64);
  const privateMode = Boolean(isPrivate);

  // In private mode, skip persisting the user message
  if (!privateMode) {
    await db.insert(messagesTable).values({
      conversationId: convId,
      role: "user",
      content,
      model,
      hasAttachment,
    });
  }

  await db
    .update(conversationsTable)
    .set({ isPrivate: privateMode, updatedAt: new Date() })
    .where(eq(conversationsTable.id, convId));

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const systemMessages: Array<{ role: string; content: string }> = [];
  if (persona) {
    systemMessages.push({ role: "system", content: persona });
  }

  const historyMessages = existingMessages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  let userMessageContent: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;

  if (attachmentImageBase64) {
    userMessageContent = [
      {
        type: "image_url",
        image_url: { url: attachmentImageBase64 },
      },
      {
        type: "text",
        text: content,
      },
    ];
  } else if (attachmentText) {
    userMessageContent = `[Attached content]\n${attachmentText}\n\n${content}`;
  } else {
    userMessageContent = content;
  }

  const chatMessages = [
    ...systemMessages,
    ...historyMessages,
    { role: "user", content: userMessageContent },
  ];

  try {
    const fullContent = await streamPollinationsChat(chatMessages, model, res);

    // In private mode, skip persisting the assistant response
    if (!privateMode) {
      const savedContent = fullContent || "I'm sorry, I couldn't generate a response. Please try again.";
      await db.insert(messagesTable).values({
        conversationId: convId,
        role: "assistant",
        content: savedContent,
        model,
        hasAttachment: false,
      });

      await db
        .update(conversationsTable)
        .set({ updatedAt: new Date() })
        .where(eq(conversationsTable.id, convId));

      // NSFW auto-flag: detect explicit content keywords and auto-flag the conversation
      const NSFW_KEYWORDS = [
        "pornograph", "xxx", "explicit sexual", "nude photo", "naked image",
        "child abuse", "csam", "lolita", "rape", "sexual assault", "incest",
        "snuff", "gore", "decapitat", "disembowel", "torture porn",
      ];
      const lowerContent = savedContent.toLowerCase();
      const matchedKw = NSFW_KEYWORDS.find((kw) => lowerContent.includes(kw));
      if (matchedKw) {
        try {
          await db.insert(moderationFlagsTable).values({
            conversationId: convId,
            reason: `Auto-flagged: detected NSFW content keyword "${matchedKw}"`,
            status: "pending",
          });
        } catch (flagErr) {
          req.log.warn({ flagErr }, "Failed to insert NSFW auto-flag");
        }
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Streaming error");
    try {
      res.write(`data: ${JSON.stringify({ error: "Failed to get AI response", done: true })}\n\n`);
      res.end();
    } catch {}
  }
});

export default router;
