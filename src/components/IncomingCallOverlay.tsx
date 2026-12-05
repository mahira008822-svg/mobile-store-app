import { Mic, MicOff, Phone, PhoneIncoming, PhoneOff, Volume2, VolumeX } from "lucide-react";
import type { CallStatus, IncomingCallInfo } from "../types.ts";

interface IncomingCallOverlayProps {
  callStatus: CallStatus;
  activeCall: IncomingCallInfo | null;
  isRingMuted: boolean;
  isMicMuted: boolean;
  audioBlocked: boolean;
  elapsedSeconds: number;
  callNotice: string | null;
  onAccept: () => void;
  onReject: () => void;
  onToggleMuteRing: () => void;
  onToggleMuteMic: () => void;
  onEndCall: () => void;
  onUnlockAudio: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function IncomingCallOverlay({
  callStatus,
  activeCall,
  isRingMuted,
  isMicMuted,
  audioBlocked,
  elapsedSeconds,
  callNotice,
  onAccept,
  onReject,
  onToggleMuteRing,
  onToggleMuteMic,
  onEndCall,
  onUnlockAudio,
}: IncomingCallOverlayProps) {
  return (
    <>
      {/* Full Incoming Call Screen while ringing */}
      {callStatus === "ringing" && activeCall && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="incoming-call-caller"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm shadow-xl overflow-hidden">
            {/* Top Status Row */}
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <PhoneIncoming className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Incoming Call</span>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                {isRingMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Ringtone Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Ringing</span>
                  </>
                )}
              </div>
            </div>

            {/* Caller Identity */}
            <div className="px-6 py-7 text-center">
              <div className="w-16 h-16 rounded-full bg-slate-900 text-white font-display text-xl font-semibold flex items-center justify-center mx-auto mb-4">
                {getInitials(activeCall.callerName)}
              </div>

              <h2
                id="incoming-call-caller"
                className="font-display text-xl font-semibold text-slate-900 text-balance"
              >
                {activeCall.callerName}
              </h2>

              <p className="text-xs text-slate-500 mt-1.5 flex items-center justify-center gap-2 tabular-nums">
                <span>{activeCall.callerRole}</span>
                <span aria-hidden="true">·</span>
                <span>{activeCall.callerNumber}</span>
              </p>

              {audioBlocked && !isRingMuted && (
                <button
                  type="button"
                  onClick={onUnlockAudio}
                  className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-200 bg-amber-50 text-amber-900 text-xs font-medium hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Tap to enable ringtone sound</span>
                </button>
              )}
            </div>

            {/* Action Buttons: Accept, Reject, Mute Ring */}
            <div className="px-5 pb-5 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onReject}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1 cursor-pointer"
                >
                  <PhoneOff className="w-4 h-4 shrink-0" />
                  <span>Reject</span>
                </button>

                <button
                  type="button"
                  onClick={onAccept}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 cursor-pointer"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>Accept</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleMuteRing}
                aria-pressed={isRingMuted}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
              >
                {isRingMuted ? (
                  <>
                    <Volume2 className="w-4 h-4 text-slate-600 shrink-0" />
                    <span>Unmute Ring</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4 text-slate-600 shrink-0" />
                    <span>Mute Ring</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Connected Call Bar */}
      {callStatus === "connected" && activeCall && (
        <div
          className="fixed bottom-4 right-4 z-40 bg-slate-900 text-white border border-slate-800 rounded-lg shadow-lg px-4 py-3 flex items-center gap-4 max-w-[calc(100vw-2rem)]"
          role="region"
          aria-label="Active call controls"
        >
          <div className="min-w-0">
            <div className="text-sm font-medium text-white truncate">
              {activeCall.callerName}
            </div>
            <div className="text-xs text-slate-300 flex items-center gap-2 tabular-nums">
              <span>Connected</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{formatDuration(elapsedSeconds)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleMuteMic}
              aria-pressed={isMicMuted}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isMicMuted
                  ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                  : "bg-slate-800 text-slate-100 hover:bg-slate-700"
              }`}
            >
              {isMicMuted ? (
                <>
                  <MicOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Unmute</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5 shrink-0" />
                  <span>Mute</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onEndCall}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PhoneOff className="w-3.5 h-3.5 shrink-0" />
              <span>End</span>
            </button>
          </div>
        </div>
      )}

      {/* Brief Call Ended / Rejected Toast */}
      {callStatus === "idle" && callNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-40 bg-white border border-slate-200 text-slate-800 rounded-md shadow-md px-4 py-2.5 text-xs font-medium"
        >
          {callNotice}
        </div>
      )}
    </>
  );
}
