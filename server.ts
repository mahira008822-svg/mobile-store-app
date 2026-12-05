import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface ChatHistoryEntry {
  role: "user" | "assistant";
  content: string;
}

interface GenerateRequestBody {
  prompt?: string;
  currentHtml?: string;
  history?: ChatHistoryEntry[];
  isAutoFix?: boolean;
}

const SYSTEM_INSTRUCTION = `You are an expert full-stack web designer and frontend engineer inside AI App Maker.
Your job is to generate a complete, working, self-contained single-file HTML5 web application or website based on the user's request (the user may write in English, Hindi, or Hinglish).

Requirements for the generated HTML:
1. Output a single, complete HTML5 document starting with <!DOCTYPE html> and ending with </html>.
2. Put all CSS inside a <style> tag in <head> and all JavaScript inside a <script> tag before </body>. Do NOT rely on external CDN frameworks (like Tailwind CDN or React CDN) because the preview must load instantaneously and reliably offline/sandboxed. Write clean, modern, responsive CSS using CSS variables, Flexbox, and Grid.
3. Make the app genuinely interactive with JavaScript: working buttons, tabs, search/filters, forms with validation and submission feedback, interactive modals/drawers, stateful lists/carts/bookings, and localStorage persistence where helpful.
4. Use crisp inline SVG icons and bespoke geometric SVG illustrations or CSS visuals instead of fragile external image URLs (never use unsplash.com, picsum.photos, or placeholder.com).
5. Ensure strong visual polish: harmonious color system, generous spacing, readable typography (system UI stack or Google Fonts with graceful fallback), clear contrast (WCAG AA), and full mobile + desktop responsiveness.
6. If the user asks for a Play Store app, Android mobile app, or Direct Message (DM) system, design a crisp mobile-first app shell with bottom navigation tabs, mobile PWA viewport meta tags, and a complete working Direct Message (DM) inbox + 1-on-1 chat screen with new conversation creation, instant send, unread counters, and localStorage persistence.
7. Keep copy and domain details authentic to the user's request. If the user writes in Hinglish/Hindi, match the language naturally in the UI copy where appropriate, or keep clean accessible labels.
8. Keep the generated HTML clean, focused, and concise (around 150-300 lines total) so it generates quickly and loads fast.
9. When editing an existing app (currentHtml is provided), carefully preserve all existing working sections, layout, and features unless the user asked to replace them, and cleanly apply the requested change.

STRICT OUTPUT FORMAT (do not wrap in JSON or markdown fences):
===TITLE===
Short 2-5 word app title
===SUMMARY===
Brief 1-2 sentence summary of what was built or updated
===HTML===
<!DOCTYPE html>
...complete HTML document...
</html>`;

function extractHtmlFallback(raw: string): string {
  const fenced = raw.match(/```html\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const docMatch = raw.match(/(<!doctype html[\s\S]*<\/html>)/i);
  if (docMatch?.[1]) {
    return docMatch[1].trim();
  }
  return raw.trim();
}

function parseFormattedOutput(rawText: string, fallbackTitle: string): {
  appTitle: string;
  summary: string;
  htmlCode: string;
} {
  const titleMatch = rawText.match(/===TITLE===\s*([\s\S]*?)(?====SUMMARY===|===HTML===|$)/i);
  const summaryMatch = rawText.match(/===SUMMARY===\s*([\s\S]*?)(?====HTML===|$)/i);
  const htmlMatch = rawText.match(/===HTML===\s*([\s\S]*)$/i);

  const appTitle = (titleMatch?.[1] || fallbackTitle).trim().replace(/^["']|["']$/g, "");
  const summary = (summaryMatch?.[1] || "Your application is ready.").trim();
  const htmlCode = extractHtmlFallback(htmlMatch?.[1] || rawText);

  return { appTitle, summary, htmlCode };
}

function parseReadableError(err: unknown): { status: number; message: string; code?: string } {
  let message = err instanceof Error ? err.message : "Failed to generate application.";
  try {
    const parsedErr = JSON.parse(message);
    if (parsedErr?.error?.message && typeof parsedErr.error.message === "string") {
      message = parsedErr.error.message;
    }
  } catch {
    // Keep original message
  }

  const lower = message.toLowerCase();
  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied") ||
    lower.includes("403")
  ) {
    return {
      status: 401,
      message: "The Gemini API key was rejected. Please check your key in Settings.",
      code: "INVALID_API_KEY",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message: "Gemini API rate limit or quota reached. Please wait a moment or check your API key in Settings.",
      code: "QUOTA_EXCEEDED",
    };
  }
  if (lower.includes("high demand") || lower.includes("unavailable") || lower.includes("503")) {
    return {
      status: 503,
      message: "The AI model is temporarily busy. Please click Generate App again in a few seconds.",
      code: "MODEL_BUSY",
    };
  }
  return { status: 500, message };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasServerKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    });
  });

  app.post("/api/generate", async (req, res) => {
    let keepAliveTimer: NodeJS.Timeout | null = null;

    try {
      const body = (req.body || {}) as GenerateRequestBody;
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      const currentHtml = typeof body.currentHtml === "string" ? body.currentHtml.trim() : "";
      const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
      const isAutoFix = Boolean(body.isAutoFix);

      if (!prompt) {
        return res.status(400).json({ error: "Please enter a description for your app or website." });
      }

      const headerKeyRaw = req.headers["x-gemini-api-key"];
      const userApiKey = typeof headerKeyRaw === "string" ? headerKeyRaw.trim() : "";
      const apiKey = userApiKey || (process.env.GEMINI_API_KEY || "").trim();

      if (!apiKey) {
        return res.status(400).json({
          error: "Gemini API key is missing. Open Settings in the header to enter your Gemini API key.",
          code: "MISSING_API_KEY",
        });
      }

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();

      const sendEvent = (payload: Record<string, unknown>) => {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
      };

      sendEvent({ type: "status", message: "Starting generation..." });

      keepAliveTimer = setInterval(() => {
        if (!res.writableEnded) {
          res.write(": ping\n\n");
        }
      }, 2500);

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const historyText =
        history.length > 0
          ? history
              .map((entry) => `${entry.role === "user" ? "User" : "Builder"}: ${entry.content}`)
              .join("\n")
          : "";

      const userPrompt = currentHtml
        ? isAutoFix
          ? [
              "AUTO-FIX MODE: The automatic app inspector detected issues or missing requested features in the current HTML application.",
              "Fix ALL listed issues completely while preserving all existing working features, layout, and data.",
              `\nIssues to fix:\n${prompt}`,
              `\nCurrent HTML code:\n${currentHtml}`,
            ].join("\n")
          : [
              "Update the existing single-file HTML application based on the user's follow-up request.",
              historyText ? `\nRecent conversation:\n${historyText}` : "",
              `\nFollow-up edit request: ${prompt}`,
              `\nCurrent HTML code:\n${currentHtml}`,
            ]
              .filter(Boolean)
              .join("\n")
        : `Build a complete, interactive single-file HTML5 web application for this request:\n\n${prompt}`;

      const streamFromModel = async (
        model: "gemini-3.1-flash-lite" | "gemini-4-hydrogen" | "gemini-2.5-flash",
        thinkingLevel?: ThinkingLevel
      ) => {
        const stream = await ai.models.generateContentStream({
          model,
          contents: userPrompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          },
        });

        let collected = "";
        for await (const chunk of stream) {
          const piece = chunk.text ?? "";
          if (piece) {
            collected += piece;
            sendEvent({ type: "progress", chars: collected.length });
          }
        }
        return collected;
      };

      const isRetryableModelErr = (err: unknown): boolean => {
        const msg = err instanceof Error ? err.message.toLowerCase() : "";
        return (
          msg.includes("503") ||
          msg.includes("unavailable") ||
          msg.includes("high demand") ||
          msg.includes("not_found") ||
          msg.includes("404") ||
          msg.includes("is not supported")
        );
      };

      let fullText = "";
      try {
        fullText = await streamFromModel("gemini-3.1-flash-lite", ThinkingLevel.MINIMAL);
      } catch (primaryErr: unknown) {
        if (!isRetryableModelErr(primaryErr)) {
          throw primaryErr;
        }
        sendEvent({ type: "status", message: "Switching to backup model..." });
        try {
          fullText = await streamFromModel("gemini-4-hydrogen", ThinkingLevel.LOW);
        } catch (secondaryErr: unknown) {
          if (!isRetryableModelErr(secondaryErr)) {
            throw secondaryErr;
          }
          sendEvent({ type: "status", message: "Trying standard Gemini model..." });
          fullText = await streamFromModel("gemini-2.5-flash");
        }
      }

      if (keepAliveTimer) {
        clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }

      if (!fullText.trim()) {
        sendEvent({ type: "error", error: "Model returned an empty response. Please try again." });
        return res.end();
      }

      const parsed = parseFormattedOutput(fullText, prompt.slice(0, 40) || "Generated App");
      if (!parsed.htmlCode || !parsed.htmlCode.toLowerCase().includes("<html")) {
        sendEvent({
          type: "error",
          error: "Generated output did not contain valid HTML. Please try again.",
        });
        return res.end();
      }

      sendEvent({
        type: "done",
        appTitle: parsed.appTitle,
        summary: parsed.summary,
        htmlCode: parsed.htmlCode,
      });
      return res.end();
    } catch (err: unknown) {
      if (keepAliveTimer) {
        clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }
      const { status, message, code } = parseReadableError(err);
      console.error("Error in /api/generate:", err);
      if (res.headersSent) {
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ type: "error", error: message, code })}\n\n`);
          res.end();
        }
        return;
      }
      return res.status(status).json({ error: message, code });
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  const distDir = path.resolve(__dirname, "dist");

  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI App Maker server listening on http://localhost:${PORT}`);
  });
}

startServer();
