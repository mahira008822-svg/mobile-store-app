import { useState, useEffect } from "react";
import { Clock, Eye, EyeOff, KeyRound, PhoneIncoming, X } from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  currentApiKey: string;
  hasServerKey: boolean;
  credits: number;
  onClose: () => void;
  onSaveApiKey: (key: string) => void;
  onTriggerCallNow: () => void;
  onScheduleCallIn5s: () => void;
}

export function SettingsModal({
  isOpen,
  currentApiKey,
  hasServerKey,
  credits,
  onClose,
  onSaveApiKey,
  onTriggerCallNow,
  onScheduleCallIn5s,
}: SettingsModalProps) {
  const [inputKey, setInputKey] = useState(currentApiKey);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setInputKey(currentApiKey);
      setShowKey(false);
    }
  }, [isOpen, currentApiKey]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveApiKey(inputKey.trim());
    onClose();
  };

  const handleClear = () => {
    setInputKey("");
    onSaveApiKey("");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-md shadow-lg">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-slate-600" />
            <h2
              id="settings-modal-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 leading-relaxed space-y-1">
            <div className="font-medium text-slate-900 tabular-nums">
              Free Credits Remaining: {credits}
            </div>
            <p>
              {hasServerKey
                ? "You can generate apps with your free credits, or enter your own Gemini API key below for unlimited personal generations."
                : "Enter your Google Gemini API key below to generate apps and websites directly."}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="gemini-api-key-input"
              className="block text-xs font-medium text-slate-700"
            >
              Gemini API Key
            </label>
            <div className="relative">
              <input
                id="gemini-api-key-input"
                type={showKey ? "text" : "password"}
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="AIza..."
                autoComplete="off"
                className="w-full pr-10 pl-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Saved locally in your browser via localStorage.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div>
              <div className="text-xs font-medium text-slate-800">
                Incoming Call Alerts
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Test how incoming calls and ringtone sound alerts appear while the app is open.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerCallNow();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
              >
                <PhoneIncoming className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>Ring Now</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onScheduleCallIn5s();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>Ring in 5s</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3 rounded-b-lg">
          {currentApiKey ? (
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-2 rounded-md text-xs font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
            >
              Remove Key
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              Save Key
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
