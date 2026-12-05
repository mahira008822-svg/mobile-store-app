import { useRef, type KeyboardEvent } from "react";
import { ArrowUp, Loader2, Plus, AlertCircle } from "lucide-react";
import { STARTER_TEMPLATES, FOLLOW_UP_SUGGESTIONS } from "../data/starters.ts";
import type { ChatMessage } from "../types.ts";
import type { AppIssue } from "../utils/appInspector.ts";
import { AppInspectorBanner } from "./AppInspectorBanner.tsx";

interface PromptPanelProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  onGenerate: () => void;
  onNewApp: () => void;
  onOpenSettings: () => void;
  history: ChatMessage[];
  activeTitle: string | null;
  hasGeneratedApp: boolean;
  isGenerating: boolean;
  isAutoFixing: boolean;
  generationStatus?: string | null;
  autoFixEnabled: boolean;
  onToggleAutoFix: () => void;
  onAutoFixNow: () => void;
  detectedIssues: AppIssue[];
  error: string | null;
  credits: number;
  hasCustomKey: boolean;
  hasServerKey: boolean;
}

export function PromptPanel({
  prompt,
  onPromptChange,
  onGenerate,
  onNewApp,
  onOpenSettings,
  history,
  activeTitle,
  hasGeneratedApp,
  isGenerating,
  isAutoFixing,
  generationStatus,
  autoFixEnabled,
  onToggleAutoFix,
  onAutoFixNow,
  detectedIssues,
  error,
  credits,
  hasCustomKey,
  hasServerKey,
}: PromptPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const needsKeyForCredits = credits <= 0 && !hasCustomKey;
  const needsApiKeyOnHost = !hasServerKey && !hasCustomKey;

  const handleStarterClick = (starterPrompt: string) => {
    onPromptChange(starterPrompt);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (!isGenerating && prompt.trim() && !needsKeyForCredits) {
        onGenerate();
      }
    }
  };

  return (
    <aside className="w-full lg:w-[410px] xl:w-[440px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col min-h-0">
      {/* Top Action Bar */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-sm font-semibold text-slate-900 truncate">
            {activeTitle ? activeTitle : "Create a New App"}
          </h1>
          <p className="text-xs text-slate-500 truncate">
            {hasGeneratedApp
              ? "Ask for follow-up edits below"
              : "Describe your app or pick a starter"}
          </p>
        </div>

        <button
          type="button"
          onClick={onNewApp}
          disabled={isGenerating}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-50 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>New App</span>
        </button>
      </div>

      {/* Scrollable Middle Area: Starters + Chat History */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-5 min-h-[180px] max-h-[360px] lg:max-h-none">
        {/* Quick Starters */}
        <div>
          <div className="text-xs font-medium text-slate-500 mb-2.5">
            Quick Starters
          </div>
          <div className="grid grid-cols-2 gap-2">
            {STARTER_TEMPLATES.map((starter, index) => {
              const isLastOdd =
                STARTER_TEMPLATES.length % 2 === 1 &&
                index === STARTER_TEMPLATES.length - 1;
              return (
                <button
                  key={starter.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => handleStarterClick(starter.prompt)}
                  className={`text-left px-3 py-2.5 rounded-md border border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-300 text-xs font-medium text-slate-800 transition-colors whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer disabled:opacity-50 ${
                    isLastOdd ? "col-span-2" : ""
                  }`}
                >
                  {starter.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chat History List */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-medium text-slate-500">
              {history.length > 0 ? "Edit History" : "Conversation"}
            </span>
            {history.length > 0 && (
              <span className="text-xs text-slate-400 tabular-nums">
                {history.filter((m) => m.role === "user").length} prompts
              </span>
            )}
          </div>

          {history.length === 0 ? (
            <div className="rounded-md border border-slate-200 bg-slate-50/60 p-3.5 text-xs text-slate-600 leading-relaxed">
              Your prompt history and follow-up edits will appear here. Once your app is generated, you can ask for changes like changing theme colors or adding a booking form.
            </div>
          ) : (
            <div className="space-y-2.5">
              {history.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`rounded-md p-3 text-xs leading-relaxed border ${
                      isUser
                        ? "bg-slate-900 text-white border-slate-900 ml-4"
                        : "bg-slate-50 text-slate-700 border-slate-200 mr-4"
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between gap-2 mb-1 text-[11px] ${
                        isUser ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      <span className="font-medium">
                        {isUser ? "You" : "AI App Maker"}
                      </span>
                      <span className="tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  </div>
                );
              })}

              {isGenerating && (
                <div className="rounded-md p-3 text-xs border border-slate-200 bg-slate-50 text-slate-600 mr-4 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 shrink-0" />
                  <span className="tabular-nums">
                    {generationStatus || "Building your single-file app..."}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Follow-up suggestions when an app exists */}
        {hasGeneratedApp && !isGenerating && (
          <div>
            <div className="text-xs font-medium text-slate-500 mb-2">
              Quick Follow-up Edits
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FOLLOW_UP_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleStarterClick(suggestion)}
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-xs text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Automatic Issue Detector & Auto-Fix Bar */}
      <AppInspectorBanner
        hasGeneratedApp={hasGeneratedApp}
        issues={detectedIssues}
        autoFixEnabled={autoFixEnabled}
        onToggleAutoFix={onToggleAutoFix}
        onAutoFixNow={onAutoFixNow}
        isAutoFixing={isAutoFixing}
        isGenerating={isGenerating}
      />

      {/* Bottom Prompt Composer */}
      <div className="p-4 sm:p-5 border-t border-slate-200 bg-white space-y-3">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1.5">
              <p className="leading-relaxed">{error}</p>
              {(error.toLowerCase().includes("settings") || error.toLowerCase().includes("api key")) && (
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="text-xs font-semibold text-red-900 underline hover:no-underline cursor-pointer"
                >
                  Open Settings
                </button>
              )}
            </div>
          </div>
        )}

        {(needsKeyForCredits || needsApiKeyOnHost) && !error && (
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-2">
            <span>
              {needsKeyForCredits
                ? "Free credits used up. Add your Gemini API key to continue."
                : "Gemini API key needed on this site. Tap Add Key to paste your key."}
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add Key
            </button>
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="app-prompt-input" className="sr-only">
            Describe your app or website
          </label>
          <textarea
            id="app-prompt-input"
            ref={textareaRef}
            rows={3}
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isGenerating}
            placeholder="Apni app ya website ke baare mein likhein... jaise: Ride app ya mobile shop site banao"
            className="w-full resize-none rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50 disabled:text-slate-500"
          />

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Ctrl + Enter to generate
            </span>

            <button
              type="button"
              onClick={onGenerate}
              disabled={isGenerating || !prompt.trim() || needsKeyForCredits}
              className="ml-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <ArrowUp className="w-4 h-4 shrink-0" />
                  <span>Generate App</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
