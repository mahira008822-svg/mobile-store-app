import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Wrench,
} from "lucide-react";
import type { AppIssue } from "../utils/appInspector.ts";

interface AppInspectorBannerProps {
  hasGeneratedApp: boolean;
  issues: AppIssue[];
  autoFixEnabled: boolean;
  onToggleAutoFix: () => void;
  onAutoFixNow: () => void;
  isAutoFixing: boolean;
  isGenerating: boolean;
}

export function AppInspectorBanner({
  hasGeneratedApp,
  issues,
  autoFixEnabled,
  onToggleAutoFix,
  onAutoFixNow,
  isAutoFixing,
  isGenerating,
}: AppInspectorBannerProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="px-4 sm:px-5 py-2.5 border-t border-slate-200 bg-slate-50/70 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isAutoFixing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
              <span className="text-xs font-medium text-blue-700 truncate">
                Auto-fixing detected issues...
              </span>
            </>
          ) : !hasGeneratedApp ? (
            <span className="text-xs text-slate-500 truncate">
              Auto-check runs after every build
            </span>
          ) : issues.length === 0 ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="text-xs font-medium text-emerald-800 truncate">
                No issues detected
              </span>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 hover:text-amber-950 truncate cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="tabular-nums truncate">
                {issues.length} {issues.length === 1 ? "issue" : "issues"} detected
              </span>
              {expanded ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasGeneratedApp && issues.length > 0 && !isAutoFixing && (
            <button
              type="button"
              onClick={onAutoFixNow}
              disabled={isGenerating}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wrench className="w-3 h-3 shrink-0" />
              <span>Auto-Fix</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleAutoFix}
            aria-pressed={autoFixEnabled}
            className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoFixEnabled
                ? "border-blue-200 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:text-slate-900"
            }`}
            title="Automatically detect and fix issues after generating an app"
          >
            Auto-Fix: {autoFixEnabled ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      {expanded && hasGeneratedApp && issues.length > 0 && (
        <ul className="space-y-1.5 pt-1 border-t border-slate-200/80">
          {issues.map((issue) => (
            <li
              key={issue.id}
              className="text-[11px] text-slate-700 leading-snug"
            >
              <span className="font-semibold text-slate-900">{issue.title}:</span>{" "}
              <span>{issue.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
