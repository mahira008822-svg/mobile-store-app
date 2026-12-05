import { useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Loader2,
  Maximize2,
  Monitor,
  Smartphone,
  Tablet,
} from "lucide-react";
import type { ActiveTab, ViewportSize } from "../types.ts";
import { STARTER_TEMPLATES } from "../data/starters.ts";
import { injectPreviewErrorBridge } from "../utils/appInspector.ts";

interface PreviewPanelProps {
  htmlCode: string;
  appTitle: string | null;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  viewport: ViewportSize;
  onViewportChange: (viewport: ViewportSize) => void;
  onDownloadHtml: () => void;
  onOpenPlayStore: () => void;
  onOpenFullscreen: () => void;
  onPickStarter: (prompt: string) => void;
  isGenerating: boolean;
}

export function PreviewPanel({
  htmlCode,
  appTitle,
  activeTab,
  onTabChange,
  viewport,
  onViewportChange,
  onDownloadHtml,
  onOpenPlayStore,
  onOpenFullscreen,
  onPickStarter,
  isGenerating,
}: PreviewPanelProps) {
  const [copied, setCopied] = useState(false);

  const hasCode = htmlCode.trim().length > 0;
  const codeLines = hasCode ? htmlCode.split("\n") : [];

  const handleCopyCode = async () => {
    if (!hasCode) return;
    try {
      await navigator.clipboard.writeText(htmlCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy via temporary textarea
      const el = document.createElement("textarea");
      el.value = htmlCode;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const frameWidthClass =
    viewport === "mobile"
      ? "w-[390px] max-w-full"
      : viewport === "tablet"
        ? "w-[768px] max-w-full"
        : "w-full";

  return (
    <section className="flex-1 min-w-0 flex flex-col bg-slate-100/70 min-h-[480px]">
      {/* Preview / Code Toolbar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Tabs */}
        <div
          className="inline-flex items-center p-1 bg-slate-100 rounded-md border border-slate-200/70 shrink-0"
          role="tablist"
          aria-label="Workspace view mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "preview"}
            onClick={() => onTabChange("preview")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeTab === "preview"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>Live Preview</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "code"}
            onClick={() => onTabChange("code")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              activeTab === "code"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Code2 className="w-3.5 h-3.5 shrink-0" />
            <span>Code</span>
          </button>
        </div>

        {/* Viewport Switcher (visible in Live Preview) */}
        {activeTab === "preview" && (
          <div
            className="hidden md:inline-flex items-center p-1 bg-slate-100 rounded-md border border-slate-200/70 shrink-0"
            role="group"
            aria-label="Preview viewport size"
          >
            <button
              type="button"
              onClick={() => onViewportChange("desktop")}
              aria-label="Desktop view"
              title="Desktop view"
              className={`p-1.5 rounded transition-colors cursor-pointer ${
                viewport === "desktop"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onViewportChange("tablet")}
              aria-label="Tablet view"
              title="Tablet view"
              className={`p-1.5 rounded transition-colors cursor-pointer ${
                viewport === "tablet"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onViewportChange("mobile")}
              aria-label="Mobile view"
              title="Mobile view"
              className={`p-1.5 rounded transition-colors cursor-pointer ${
                viewport === "mobile"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {activeTab === "code" && (
            <button
              type="button"
              onClick={handleCopyCode}
              disabled={!hasCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-45 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPlayStore}
            disabled={!hasCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-45 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>APK / Play Store</span>
          </button>

          <button
            type="button"
            onClick={onDownloadHtml}
            disabled={!hasCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-45 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Download HTML</span>
          </button>

          <button
            type="button"
            onClick={onOpenFullscreen}
            disabled={!hasCode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-45 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            <span>Open Fullscreen</span>
          </button>
        </div>
      </div>

      {/* Main Content Viewport */}
      <div className="flex-1 min-h-0 relative flex flex-col overflow-hidden">
        {isGenerating && !hasCode && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center mb-4">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            </div>
            <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
              Generating your application
            </h2>
            <p className="text-sm text-slate-500 max-w-sm">
              Writing responsive HTML, CSS, and interactive JavaScript for your preview.
            </p>
          </div>
        )}

        {!isGenerating && !hasCode && (
          <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
            <div className="max-w-lg w-full bg-white border border-slate-200 rounded-lg p-6 sm:p-8 text-center">
              <h2 className="font-display text-lg font-semibold text-slate-900 mb-2">
                Your live app preview appears here
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Describe what you want to build in the left panel, or load one of the starter templates below to test it right away.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {STARTER_TEMPLATES.map((starter, index) => {
                  const isLastOdd =
                    STARTER_TEMPLATES.length % 2 === 1 &&
                    index === STARTER_TEMPLATES.length - 1;
                  return (
                    <button
                      key={starter.id}
                      type="button"
                      onClick={() => onPickStarter(starter.prompt)}
                      className={`p-3 rounded-md border border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isLastOdd ? "sm:col-span-2" : ""
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 mb-0.5">
                        {starter.label}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        Click to fill prompt
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {hasCode && activeTab === "preview" && (
          <div className="flex-1 min-h-0 p-3 sm:p-5 flex justify-center overflow-auto relative">
            <div
              className={`${frameWidthClass} min-h-[440px] h-full bg-white border border-slate-200 rounded-md overflow-hidden transition-[width] duration-200 relative`}
            >
              {isGenerating && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-[1px] z-10 flex flex-col items-center justify-center gap-2.5">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                  <span className="text-xs font-medium text-slate-700">
                    Updating {appTitle || "application"}...
                  </span>
                </div>
              )}
              <iframe
                title={appTitle || "Generated App Live Preview"}
                srcDoc={injectPreviewErrorBridge(htmlCode)}
                sandbox="allow-scripts allow-forms allow-modals allow-popups"
                className="w-full h-full border-0 bg-white"
              />
            </div>
          </div>
        )}

        {hasCode && activeTab === "code" && (
          <div className="flex-1 min-h-0 flex flex-col bg-slate-950 text-slate-100">
            <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono truncate">
                {(appTitle || "index").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html
              </span>
              <span className="tabular-nums shrink-0">
                {codeLines.length} lines · {(htmlCode.length / 1024).toFixed(1)} KB
              </span>
            </div>

            <div className="flex-1 overflow-auto p-4 font-mono text-xs leading-6">
              <table className="w-full border-collapse">
                <tbody>
                  {codeLines.map((line, index) => (
                    <tr key={index} className="hover:bg-slate-900/70">
                      <td className="select-none text-right pr-4 text-slate-600 w-10 align-top tabular-nums">
                        {index + 1}
                      </td>
                      <td className="whitespace-pre text-slate-200 break-normal">
                        {line || " "}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
