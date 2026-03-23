import { Router, type IRouter } from "express";

const router: IRouter = Router();

function requireAuth(req: Parameters<Parameters<IRouter["get"]>[1]>[0], res: Parameters<Parameters<IRouter["get"]>[1]>[1], next: Parameters<Parameters<IRouter["get"]>[1]>[2]): void {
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

router.get("/imagine/video", requireAuth, async (req, res): Promise<void> => {
  const prompt = req.query.prompt as string | undefined;

  if (!prompt) {
    res.status(400).json({ error: "prompt is required" });
    return;
  }

  const seed = Math.floor(Math.random() * 99999);

  try {
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=640&height=360&nologo=true&seed=${seed}&model=flux-realism`;

    const probe = await fetch(pollinationsUrl, { method: "HEAD" });
    if (!probe.ok) {
      throw new Error(`Pollinations returned ${probe.status}`);
    }

    res.json({ url: pollinationsUrl });
  } catch (err) {
    const fallback = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=640&height=360&nologo=true&seed=${seed}`;
    res.json({ url: fallback });
  }
});

export default router;
