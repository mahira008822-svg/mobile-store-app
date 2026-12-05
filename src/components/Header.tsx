import { FolderOpen, KeyRound, MessageSquare, PhoneIncoming, Settings } from "lucide-react";

interface HeaderProps {
  credits: number;
  projectCount: number;
  unreadMessages: number;
  hasCustomKey: boolean;
  isCallActive: boolean;
  onTriggerCall: () => void;
  onOpenMessages: () => void;
  onOpenProjects: () => void;
  onOpenSettings: () => void;
}

export function Header({
  credits,
  projectCount,
  unreadMessages,
  hasCustomKey,
  isCallActive,
  onTriggerCall,
  onOpenMessages,
  onOpenProjects,
  onOpenSettings,
}: HeaderProps) {
  const isOutOfCredits = credits <= 0 && !hasCustomKey;

  return (
    <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <div
          className="w-7 h-7 rounded-md bg-slate-900 text-white flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="2" y="2" width="5" height="5" rx="1" fill="currentColor" />
            <rect x="9" y="2" width="5" height="5" rx="1" fill="currentColor" opacity="0.55" />
            <rect x="2" y="9" width="5" height="5" rx="1" fill="currentColor" opacity="0.55" />
            <rect x="9" y="9" width="5" height="5" rx="1" fill="#3B82F6" />
          </svg>
        </div>
        <span className="font-display text-base sm:text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          AI App Maker
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0 overflow-x-auto">
        <div
          className={`px-3 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 tabular-nums flex items-center gap-1.5 ${
            hasCustomKey
              ? "bg-blue-50/70 border-blue-200 text-blue-700"
              : isOutOfCredits
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-slate-50 border-slate-200 text-slate-700"
          }`}
          title={
            hasCustomKey
              ? "Using your personal Gemini API key"
              : "Remaining free app generations"
          }
        >
          {hasCustomKey ? (
            <>
              <KeyRound className="w-3.5 h-3.5 shrink-0" />
              <span>API Key Active · {credits} Credits</span>
            </>
          ) : (
            <span>{credits} Free Credits</span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenMessages}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-slate-500 shrink-0" />
          <span className="hidden md:inline">Direct Messages</span>
          <span className="md:hidden">DM</span>
          {unreadMessages > 0 && (
            <span className="text-xs font-semibold text-blue-600 tabular-nums">
              ({unreadMessages})
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onTriggerCall}
          disabled={isCallActive}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-50 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer"
        >
          <PhoneIncoming className="w-4 h-4 text-slate-500 shrink-0" />
          <span className="hidden sm:inline">Incoming Call</span>
          <span className="sm:hidden">Call</span>
        </button>

        <button
          type="button"
          onClick={onOpenProjects}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer"
        >
          <FolderOpen className="w-4 h-4 text-slate-500 shrink-0" />
          <span>My Projects</span>
          {projectCount > 0 && (
            <span className="text-xs text-slate-400 tabular-nums">({projectCount})</span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 cursor-pointer"
        >
          <Settings className="w-4 h-4 text-slate-500 shrink-0" />
          <span>Settings</span>
        </button>
      </div>
    </header>
  );
}
