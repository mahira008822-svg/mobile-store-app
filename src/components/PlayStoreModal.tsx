import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Package,
  Smartphone,
  X,
} from "lucide-react";
import { createZipBlob } from "../utils/zipBuilder.ts";
import {
  buildAndroidProjectFiles,
  sanitizePackageId,
} from "../utils/androidProjectGenerator.ts";

interface PlayStoreModalProps {
  isOpen: boolean;
  htmlCode: string;
  appTitle: string | null;
  onClose: () => void;
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  downloadBlob(filename, blob);
}

function buildInlineSvgIcon(title: string, color: string): string {
  const letter = (title.trim()[0] || "A").toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${color}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="250" font-weight="700">${letter}</text></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function PlayStoreModal({
  isOpen,
  htmlCode,
  appTitle,
  onClose,
}: PlayStoreModalProps) {
  const defaultName = appTitle?.trim() || "My Android App";
  const defaultSlug =
    defaultName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 24) || "myapp";

  const [appName, setAppName] = useState(defaultName);
  const [packageId, setPackageId] = useState(`com.aiappmaker.${defaultSlug}`);
  const [version, setVersion] = useState("1.0.0");
  const [themeColor, setThemeColor] = useState("#2563EB");
  const [shortDesc, setShortDesc] = useState(
    "Fast mobile app built with AI App Maker."
  );
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [downloadedApkZip, setDownloadedApkZip] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const nextName = appTitle?.trim() || "My Android App";
      const nextSlug =
        nextName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "")
          .slice(0, 24) || "myapp";
      setAppName(nextName);
      setPackageId(`com.aiappmaker.${nextSlug}`);
      setDownloadedApkZip(false);
    }
  }, [isOpen, appTitle]);

  if (!isOpen) return null;

  const cleanPackageId = sanitizePackageId(packageId);

  const manifestJson = JSON.stringify(
    {
      name: appName.trim() || "My Android App",
      short_name: (appName.trim() || "MyApp").slice(0, 14),
      description: shortDesc.trim(),
      start_url: "./index.html",
      display: "standalone",
      orientation: "portrait",
      background_color: "#ffffff",
      theme_color: themeColor,
      icons: [
        {
          src: buildInlineSvgIcon(appName, themeColor),
          sizes: "512x512",
          type: "image/svg+xml",
          purpose: "any maskable",
        },
      ],
    },
    null,
    2
  );

  const serviceWorkerJs = `const CACHE_NAME = "${cleanPackageId}-v${version}";
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(["./", "./index.html", "./manifest.webmanifest"]))
  );
});
self.addEventListener("fetch", (event) => {
  event.respondWith(caches.match(event.request).then((res) => res || fetch(event.request)));
});
`;

  const buildMobileReadyHtml = () => {
    const headAdditions = `
  <meta name="theme-color" content="${themeColor}" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-title" content="${appName.replace(/"/g, "&quot;")}" />
  <link rel="manifest" href="./manifest.webmanifest" />`;

    const swScript = `
  <script>
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function () {});
      });
    }
  </script>`;

    let output = htmlCode;
    if (output.includes("</head>")) {
      output = output.replace("</head>", `${headAdditions}\n</head>`);
    } else {
      output = `${headAdditions}\n${output}`;
    }

    if (output.includes("</body>")) {
      output = output.replace("</body>", `${swScript}\n</body>`);
    } else {
      output = `${output}\n${swScript}`;
    }

    return output;
  };

  const handleDownloadAndroidZip = () => {
    if (!htmlCode.trim()) return;
    const files = buildAndroidProjectFiles({
      appName,
      packageId: cleanPackageId,
      versionName: version,
      themeColor,
      htmlCode: buildMobileReadyHtml(),
    });
    const zipBlob = createZipBlob(files);
    const slug =
      (appName || "android-app")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "android-app";
    downloadBlob(`${slug}-android-apk-project.zip`, zipBlob);
    setDownloadedApkZip(true);
    window.setTimeout(() => setDownloadedApkZip(false), 3000);
  };

  const bubblewrapCmd = `npx @bubblewrap/cli init --manifest https://your-domain.vercel.app/manifest.webmanifest && npx @bubblewrap/cli build`;

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(bubblewrapCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="play-store-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-600" />
            <h2
              id="play-store-modal-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Android APK & Play Store Export
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Play Store Export"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* App Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="ps-app-name"
                className="block text-xs font-medium text-slate-700"
              >
                Android App Name
              </label>
              <input
                id="ps-app-name"
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ps-package-id"
                className="block text-xs font-medium text-slate-700"
              >
                Android Package ID
              </label>
              <input
                id="ps-package-id"
                type="text"
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ps-version"
                className="block text-xs font-medium text-slate-700"
              >
                Version
              </label>
              <input
                id="ps-version"
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ps-theme-color"
                className="block text-xs font-medium text-slate-700"
              >
                Theme Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="ps-theme-color"
                  type="color"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="h-8 w-10 rounded border border-slate-300 bg-white cursor-pointer"
                />
                <input
                  type="text"
                  value={themeColor}
                  onChange={(e) => setThemeColor(e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="ps-short-desc"
              className="block text-xs font-medium text-slate-700"
            >
              Short Store Description
            </label>
            <input
              id="ps-short-desc"
              type="text"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Primary Native Android APK Project Export */}
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-950">
                  <Package className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>1. Native Android APK Studio Project (.zip)</span>
                </div>
                <p className="text-[11px] text-emerald-900/80 leading-relaxed mt-1">
                  Includes <span className="font-mono">MainActivity.java</span>,{" "}
                  <span className="font-mono">AndroidManifest.xml</span>,{" "}
                  <span className="font-mono">build.gradle</span>, your app in{" "}
                  <span className="font-mono">assets/index.html</span>, and a ready{" "}
                  <span className="font-mono">build-apk.yml</span> GitHub Cloud APK builder.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadAndroidZip}
              disabled={!htmlCode.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              {downloadedApkZip ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Downloaded Android APK Project (.zip)</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Download Android APK Project (.zip)</span>
                </>
              )}
            </button>

            <div className="rounded-md bg-white/85 border border-emerald-200/80 p-2.5 text-[11px] text-slate-700 leading-relaxed space-y-1">
              <div className="font-semibold text-slate-900">
                Get installable .apk directly (no PC needed):
              </div>
              <p>
                1. Unzip &amp; upload these files to a GitHub repo.
                <br />
                2. Open GitHub <span className="font-semibold">Actions → Build Android APK → Run workflow</span>.
                <br />
                3. Download <span className="font-mono text-slate-900">app-debug.apk</span> (~90s) and install on Android! (Or run <span className="font-mono text-slate-900">gradle assembleDebug</span> on PC.)
              </p>
            </div>
          </div>

          {/* Download Individual PWA Files */}
          <div className="pt-1 space-y-2">
            <div className="text-xs font-medium text-slate-800">
              2. Download Play Store PWA Files (Individual)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadTextFile("index.html", buildMobileReadyHtml(), "text/html")
                }
                disabled={!htmlCode.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>index.html</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    "manifest.webmanifest",
                    manifestJson,
                    "application/manifest+json"
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>manifest</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  downloadTextFile("sw.js", serviceWorkerJs, "application/javascript")
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span>sw.js</span>
              </button>
            </div>
          </div>

          {/* Bubblewrap Command */}
          <div className="pt-1 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-800">
                3. Play Store .aab via Bubblewrap CLI
              </span>
              <button
                type="button"
                onClick={handleCopyCmd}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline cursor-pointer"
              >
                {copiedCmd ? (
                  <>
                    <Check className="w-3 h-3" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy command</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3 rounded-md bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto">
              {bubblewrapCmd}
            </pre>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/60 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-xs font-medium text-white transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
