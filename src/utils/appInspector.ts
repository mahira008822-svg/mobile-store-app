export interface AppIssue {
  id: string;
  severity: "error" | "warning";
  title: string;
  detail: string;
  fixInstruction: string;
}

interface PromptRequirementRule {
  id: string;
  promptPattern: RegExp;
  label: string;
  verifyDom: (doc: Document, htmlLower: string) => boolean;
  fixInstruction: string;
}

const PROMPT_FEATURE_RULES: PromptRequirementRule[] = [
  {
    id: "missing-file-upload",
    promptPattern: /\b(upload|document|aadhaar|pan|kyc|file|photo|image upload)\b/i,
    label: "Missing file/document upload control",
    verifyDom: (doc) => doc.querySelectorAll('input[type="file"]').length > 0,
    fixInstruction:
      'Add a working <input type="file"> upload control with file name/size preview and validation.',
  },
  {
    id: "missing-search",
    promptPattern: /\b(search|khoj|filter|dhund|find)\b/i,
    label: "Missing search or filter input",
    verifyDom: (doc, htmlLower) =>
      doc.querySelectorAll('input[type="search"], input[placeholder*="search" i], input[placeholder*="filter" i]').length > 0 ||
      htmlLower.includes("oninput") ||
      htmlLower.includes("filter("),
    fixInstruction:
      "Add a live working search/filter input that filters visible items in real time.",
  },
  {
    id: "missing-admin-panel",
    promptPattern: /\b(admin|admin panel|dashboard|manage)\b/i,
    label: "Missing admin/management section",
    verifyDom: (_doc, htmlLower) =>
      htmlLower.includes("admin") &&
      (htmlLower.includes("<table") || htmlLower.includes("manage") || htmlLower.includes("status")),
    fixInstruction:
      "Add a working Admin Panel view/tab where records, statuses, and items can be viewed and updated.",
  },
  {
    id: "missing-dm-chat",
    promptPattern: /\b(direct message|dm|chat|message|messaging)\b/i,
    label: "Missing interactive chat / direct message interface",
    verifyDom: (doc, htmlLower) =>
      (doc.querySelectorAll("input, textarea").length > 0 &&
        (htmlLower.includes("send") || htmlLower.includes("message") || htmlLower.includes("chat"))) ||
      htmlLower.includes("messages"),
    fixInstruction:
      "Add a working Direct Message / Chat interface with message list, input field, and working Send button.",
  },
  {
    id: "missing-address-change",
    promptPattern: /\b(address|location|pickup|drop|delivery)\b/i,
    label: "Missing address or location input",
    verifyDom: (doc, htmlLower) =>
      doc.querySelectorAll("input, textarea, select").length > 0 &&
      (htmlLower.includes("address") || htmlLower.includes("location") || htmlLower.includes("pickup")),
    fixInstruction:
      "Add an editable address / location input and save/change confirmation.",
  },
];

export function inspectGeneratedApp(
  htmlCode: string,
  userPrompt: string = ""
): AppIssue[] {
  const code = htmlCode.trim();
  if (!code) return [];

  const issues: AppIssue[] = [];
  const lower = code.toLowerCase();

  // 1. HTML5 Doctype & Structure
  if (!lower.includes("<!doctype html") || !lower.includes("<html") || !lower.includes("<body")) {
    issues.push({
      id: "invalid-html-structure",
      severity: "error",
      title: "Incomplete HTML5 document structure",
      detail: "The generated code is missing <!DOCTYPE html>, <html>, or <body> tags.",
      fixInstruction: "Wrap the app in a valid, complete HTML5 document starting with <!DOCTYPE html>.",
    });
  }

  // 2. Mobile Viewport Meta
  if (!lower.includes('name="viewport"') && !lower.includes("name='viewport'")) {
    issues.push({
      id: "missing-viewport",
      severity: "warning",
      title: "Missing mobile viewport meta tag",
      detail: "Without a viewport meta tag, the app will look zoomed out on mobile screens.",
      fixInstruction: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0"> in <head>.',
    });
  }

  // 3. Parse DOM safely
  let doc: Document | null = null;
  try {
    const parser = new DOMParser();
    doc = parser.parseFromString(code, "text/html");
  } catch {
    doc = null;
  }

  // 4. CSS & Responsiveness
  const styleTags = doc ? Array.from(doc.querySelectorAll("style")) : [];
  const combinedCss = styleTags.map((s) => s.textContent || "").join("\n");
  if (!combinedCss.trim()) {
    issues.push({
      id: "missing-styles",
      severity: "error",
      title: "No CSS styling found",
      detail: "The app has no <style> rules, so the layout will render unstyled.",
      fixInstruction: "Add complete modern CSS inside a <style> tag in <head> with clean layout, spacing, and colors.",
    });
  } else if (
    !combinedCss.includes("@media") &&
    !combinedCss.includes("auto-fit") &&
    !combinedCss.includes("auto-fill") &&
    !combinedCss.includes("flex-wrap")
  ) {
    issues.push({
      id: "missing-responsive-css",
      severity: "warning",
      title: "No responsive mobile CSS rules",
      detail: "Add @media queries or responsive flex/grid wrapping so mobile screens don't overflow.",
      fixInstruction: "Add @media (max-width: 768px) responsive layout rules and prevent horizontal overflow.",
    });
  }

  // 5. JavaScript Syntax Check & Interactivity Check
  const scriptTags = doc ? Array.from(doc.querySelectorAll("script")) : [];
  const inlineScripts = scriptTags
    .filter((s) => !s.getAttribute("src"))
    .map((s) => s.textContent || "");
  const combinedJs = inlineScripts.join("\n").trim();

  for (let i = 0; i < inlineScripts.length; i++) {
    const scriptText = inlineScripts[i].trim();
    if (!scriptText) continue;
    try {
      // Syntax-parse only; does not execute code
      new Function(scriptText);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Invalid JavaScript syntax";
      issues.push({
        id: `js-syntax-${i}`,
        severity: "error",
        title: "JavaScript syntax error detected",
        detail: errMsg,
        fixInstruction: `Fix the JavaScript syntax error (${errMsg}) so all interactive features run properly.`,
      });
    }
  }

  const buttonCount = doc ? doc.querySelectorAll("button, form").length : 0;
  const hasInlineHandlers = /on(click|submit|change|input)\s*=/i.test(code);
  const hasJsListeners =
    combinedJs.includes("addEventListener") ||
    /\.on(click|submit|change|input)\s*=/.test(combinedJs);

  if (buttonCount > 0 && !combinedJs && !hasInlineHandlers) {
    issues.push({
      id: "unwired-controls",
      severity: "error",
      title: "Buttons/forms have no JavaScript handlers",
      detail: `Found ${buttonCount} interactive controls, but no JavaScript logic is wired up.`,
      fixInstruction: "Write working JavaScript inside <script> to wire every button, form, and tab with real state updates.",
    });
  } else if (buttonCount >= 2 && !hasInlineHandlers && !hasJsListeners) {
    issues.push({
      id: "missing-event-listeners",
      severity: "warning",
      title: "Interactive controls may not be wired",
      detail: "Found buttons/forms, but could not detect click/submit event listeners.",
      fixInstruction: "Ensure all buttons, tabs, and forms have working addEventListener or onclick/onsubmit handlers.",
    });
  }

  // 6. Fragile External Placeholder Image URLs
  if (/(unsplash\.com|picsum\.photos|via\.placeholder\.com|placeholder\.com)/i.test(code)) {
    issues.push({
      id: "external-image-urls",
      severity: "warning",
      title: "Uses fragile external placeholder image URLs",
      detail: "External image links can fail to load in previews or offline bundles.",
      fixInstruction: "Replace external placeholder image URLs with crisp inline SVG graphics or styled CSS containers.",
    });
  }

  // 7. Prompt Feature Completeness Check
  if (doc && userPrompt.trim()) {
    for (const rule of PROMPT_FEATURE_RULES) {
      if (rule.promptPattern.test(userPrompt) && !rule.verifyDom(doc, lower)) {
        issues.push({
          id: rule.id,
          severity: "error",
          title: rule.label,
          detail: "Your prompt asked for this feature, but it appears missing in the generated page.",
          fixInstruction: rule.fixInstruction,
        });
      }
    }
  }

  return issues;
}

export function injectPreviewErrorBridge(htmlCode: string): string {
  const bridge = `<script>
(function(){
  function sendErr(msg){
    try{ window.parent.postMessage({ type: "PREVIEW_RUNTIME_ERROR", message: String(msg || "Runtime error") }, "*"); }catch(e){}
  }
  window.addEventListener("error", function(e){
    sendErr(e.message || "Script error");
  });
  window.addEventListener("unhandledrejection", function(e){
    var reason = e.reason && e.reason.message ? e.reason.message : e.reason;
    sendErr(reason || "Unhandled promise rejection");
  });
})();
</script>`;

  if (/<head[^>]*>/i.test(htmlCode)) {
    return htmlCode.replace(/<head([^>]*)>/i, `<head$1>\n${bridge}`);
  }
  return `${bridge}\n${htmlCode}`;
}
