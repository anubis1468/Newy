import { Router, type IRouter } from "express";
import type { Request, Response, NextFunction } from "express";

const router: IRouter = Router();

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  next();
}

router.get("/imagine/image", requireAuth, async (req, res): Promise<void> => {
  const prompt = req.query.prompt as string | undefined;
  const width = Number(req.query.width ?? 1024);
  const height = Number(req.query.height ?? 1024);
  const seed = req.query.seed ? Number(req.query.seed) : Math.floor(Math.random() * 99999);

  if (!prompt) {
    res.status(400).json({ error: "prompt is required" });
    return;
  }

  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&nologo=true&seed=${seed}`;
  res.json({ url });
});

const VIDEO_BASE = "https://gen.pollinations.ai/video";

router.get("/imagine/video", requireAuth, async (req, res): Promise<void> => {
  const prompt = req.query.prompt as string | undefined;

  if (!prompt) {
    res.status(400).json({ error: "prompt is required" });
    return;
  }

  const seed = Math.floor(Math.random() * 99999);
  const videoUrl = `${VIDEO_BASE}/${encodeURIComponent(prompt)}?model=seedance&seed=${seed}&nologo=true`;

  const MAX_POLLS = 10;
  const POLL_MS = 3000;

  for (let i = 0; i < MAX_POLLS; i++) {
    try {
      const probe = await fetch(videoUrl, { method: "GET" });

      if (probe.status === 200) {
        const contentType = probe.headers.get("content-type") ?? "";
        if (contentType.startsWith("video/") || contentType === "application/octet-stream") {
          res.json({ url: videoUrl });
          return;
        }
        if (contentType.startsWith("image/")) {
          res.json({ url: videoUrl, type: "image" });
          return;
        }
      }

      if (probe.status === 202 || probe.status === 503) {
        await new Promise<void>((resolve) => setTimeout(resolve, POLL_MS));
        continue;
      }

      break;
    } catch {
      break;
    }
  }

  const fallbackImageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=576&nologo=true&seed=${seed}`;
  res.json({ url: fallbackImageUrl, type: "image" });
});

export default router;
