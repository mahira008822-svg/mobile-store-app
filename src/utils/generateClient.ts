import type { ChatMessage } from "../types.ts";

export interface GenerateSuccessResult {
  appTitle: string;
  summary: string;
  htmlCode: string;
}

export async function callGenerateApi(params: {
  prompt: string;
  currentHtml: string;
  history?: Array<Pick<ChatMessage, "role" | "content">>;
  isAutoFix?: boolean;
  customApiKey?: string;
  onProgress?: (statusText: string) => void;
}): Promise<GenerateSuccessResult> {
  const {
    prompt,
    currentHtml,
    history,
    isAutoFix = false,
    customApiKey = "",
    onProgress,
  } = params;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (customApiKey) {
    headers["x-gemini-api-key"] = customApiKey;
  }

  const response = await fetch("/api/generate", {
    method: "POST",
    headers,
    body: JSON.stringify({
      prompt,
      currentHtml,
      history,
      isAutoFix,
    }),
  });

  const contentType = (response.headers.get("content-type") || "").toLowerCase();

  if (!response.ok && !contentType.includes("text/event-stream")) {
    const errData = await response.json().catch(() => ({}));
    if (typeof errData.error === "string" && errData.error) {
      throw new Error(errData.error);
    }
    if (response.status === 404) {
      throw new Error(
        "API endpoint (/api/generate) not found on this deployment. Push the latest code (including api/generate.ts and vercel.json) and redeploy."
      );
    }
    throw new Error(`Generation failed with status ${response.status}.`);
  }

  // Fallback for standard JSON responses
  if (!contentType.includes("text/event-stream") || !response.body) {
    const data = await response.json().catch(() => ({}));
    if (!data || typeof data.htmlCode !== "string" || !data.htmlCode) {
      throw new Error(
        typeof data?.error === "string" && data.error
          ? data.error
          : "No HTML code was returned. Please try again."
      );
    }
    return {
      appTitle:
        typeof data.appTitle === "string" && data.appTitle.trim()
          ? data.appTitle.trim()
          : "Generated App",
      summary:
        typeof data.summary === "string" && data.summary.trim()
          ? data.summary.trim()
          : "Your application is ready.",
      htmlCode: data.htmlCode,
    };
  }

  // Consume SSE stream
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: GenerateSuccessResult | null = null;

  const processEventBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const jsonText = line.slice(5).trim();
      if (!jsonText) continue;

      let eventPayload: Record<string, unknown>;
      try {
        eventPayload = JSON.parse(jsonText) as Record<string, unknown>;
      } catch {
        continue;
      }

      if (eventPayload.type === "status" && typeof eventPayload.message === "string") {
        onProgress?.(eventPayload.message);
      } else if (eventPayload.type === "progress" && typeof eventPayload.chars === "number") {
        const kb = (eventPayload.chars / 1024).toFixed(1);
        onProgress?.(`Writing app code... ${kb} KB`);
      } else if (eventPayload.type === "error") {
        throw new Error(
          typeof eventPayload.error === "string" && eventPayload.error
            ? eventPayload.error
            : "Generation failed. Please try again."
        );
      } else if (eventPayload.type === "done") {
        const html = typeof eventPayload.htmlCode === "string" ? eventPayload.htmlCode : "";
        if (!html) {
          throw new Error("No HTML code was returned. Please try again.");
        }
        finalResult = {
          appTitle:
            typeof eventPayload.appTitle === "string" && eventPayload.appTitle.trim()
              ? eventPayload.appTitle.trim()
              : "Generated App",
          summary:
            typeof eventPayload.summary === "string" && eventPayload.summary.trim()
              ? eventPayload.summary.trim()
              : "Your application is ready.",
          htmlCode: html,
        };
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split(/\r?\n\r?\n/);
    buffer = parts.pop() || "";
    for (const part of parts) {
      if (part.trim()) {
        processEventBlock(part);
      }
    }
  }

  if (buffer.trim()) {
    processEventBlock(buffer);
  }

  if (!finalResult) {
    throw new Error("Stream ended before the app finished generating. Please try again.");
  }

  return finalResult;
}
