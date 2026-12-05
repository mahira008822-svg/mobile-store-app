import { useEffect } from "react";
import { Download, Minimize2 } from "lucide-react";

interface FullscreenModalProps {
  isOpen: boolean;
  htmlCode: string;
  appTitle: string | null;
  onClose: () => void;
  onDownloadHtml: () => void;
}

export function FullscreenModal({
  isOpen,
  htmlCode,
  appTitle,
  onClose,
  onDownloadHtml,
}: FullscreenModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !htmlCode) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Fullscreen Preview"
    >
      <div className="h-12 shrink-0 bg-slate-900 text-white px-4 flex items-center justify-between gap-4">
        <span className="font-display text-sm font-medium truncate">
          {appTitle || "Fullscreen Preview"}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download HTML</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white text-slate-900 hover:bg-slate-100 text-xs font-medium transition-colors cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Exit Fullscreen</span>
          </button>
        </div>
      </div>

      <iframe
        title={appTitle || "Fullscreen Live Preview"}
        srcDoc={htmlCode}
        sandbox="allow-scripts allow-forms allow-modals allow-popups"
        className="flex-1 w-full h-full border-0 bg-white"
      />
    </div>
  );
}
