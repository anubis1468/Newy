import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";

const router: IRouter = Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.post("/upload", upload.single("file"), async (req, res): Promise<void> => {
  if (!req.isAuthenticated() || !req.user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  if (!req.file) {
    res.status(400).json({ error: "No file provided" });
    return;
  }

  const { originalname, mimetype, buffer } = req.file;
  const ext = path.extname(originalname).toLowerCase();

  if (mimetype.startsWith("image/")) {
    const base64 = `data:${mimetype};base64,${buffer.toString("base64")}`;
    res.json({
      type: "image",
      content: base64,
      mimeType: mimetype,
      filename: originalname,
    });
    return;
  }

  if (mimetype === "application/pdf" || ext === ".pdf") {
    try {
      type PdfParseResult = { text: string; numpages: number };
      type PdfParseFn = (buf: Buffer) => Promise<PdfParseResult>;
      const pdfMod = await import("pdf-parse") as unknown as { default?: PdfParseFn } | PdfParseFn;
      const pdfParse: PdfParseFn = (typeof pdfMod === "function") ? pdfMod : (pdfMod as { default: PdfParseFn }).default;
      const data = await pdfParse(buffer);
      res.json({
        type: "text",
        content: data.text.slice(0, 50000),
        mimeType: mimetype,
        filename: originalname,
      });
    } catch {
      res.status(400).json({ error: "Failed to parse PDF" });
    }
    return;
  }

  if (
    mimetype.startsWith("text/") ||
    [".txt", ".md", ".csv", ".json", ".js", ".ts", ".py", ".html", ".css"].includes(ext)
  ) {
    const text = buffer.toString("utf-8");
    res.json({
      type: "text",
      content: text.slice(0, 50000),
      mimeType: mimetype,
      filename: originalname,
    });
    return;
  }

  res.status(400).json({ error: "Unsupported file type" });
});

export default router;
