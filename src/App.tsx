import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "./components/Header.tsx";
import { PromptPanel } from "./components/PromptPanel.tsx";
import { PreviewPanel } from "./components/PreviewPanel.tsx";
import { ProjectsModal } from "./components/ProjectsModal.tsx";
import { SettingsModal } from "./components/SettingsModal.tsx";
import { FullscreenModal } from "./components/FullscreenModal.tsx";
import { IncomingCallOverlay } from "./components/IncomingCallOverlay.tsx";
import { DirectMessageModal } from "./components/DirectMessageModal.tsx";
import { PlayStoreModal } from "./components/PlayStoreModal.tsx";
import type {
  ActiveTab,
  CallStatus,
  ChatMessage,
  DirectThread,
  IncomingCallInfo,
  Project,
  ViewportSize,
} from "./types.ts";
import { ringtone } from "./utils/ringtone.ts";
import {
  inspectGeneratedApp,
  type AppIssue,
} from "./utils/appInspector.ts";
import { callGenerateApi } from "./utils/generateClient.ts";
import {
  INITIAL_FREE_CREDITS,
  loadActiveProjectId,
  loadCredits,
  loadCustomApiKey,
  loadDirectThreads,
  loadProjects,
  saveActiveProjectId,
  saveCredits,
  saveCustomApiKey,
  saveDirectThreads,
  saveProjects,
} from "./utils/storage.ts";

const SAMPLE_CALLERS: Array<Omit<IncomingCallInfo, "id">> = [
  {
    callerName: "Aarav Sharma",
    callerRole: "Product Support",
    callerNumber: "+91 98765 43210",
  },
  {
    callerName: "Priya Verma",
    callerRole: "Ride Dispatch",
    callerNumber: "+91 98112 77420",
  },
  {
    callerName: "Rohan Mehta",
    callerRole: "Client Inquiry",
    callerNumber: "+91 99204 51890",
  },
];

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatCallNoticeDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(() => loadProjects());
  const [credits, setCredits] = useState<number>(() => loadCredits());
  const [customApiKey, setCustomApiKey] = useState<string>(() => loadCustomApiKey());
  const [hasServerKey, setHasServerKey] = useState<boolean>(true);

  const [activeProjectId, setActiveProjectId] = useState<string | null>(() => {
    const savedId = loadActiveProjectId();
    const savedProjects = loadProjects();
    if (savedId && savedProjects.some((p) => p.id === savedId)) {
      return savedId;
    }
    return null;
  });

  const initialProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const [appTitle, setAppTitle] = useState<string | null>(
    initialProject ? initialProject.title : null
  );
  const [htmlCode, setHtmlCode] = useState<string>(
    initialProject ? initialProject.htmlCode : ""
  );
  const [history, setHistory] = useState<ChatMessage[]>(
    initialProject ? initialProject.history : []
  );

  const [prompt, setPrompt] = useState<string>("");
  const [activeTab, setActiveTab] = useState<ActiveTab>("preview");
  const [viewport, setViewport] = useState<ViewportSize>("desktop");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isAutoFixing, setIsAutoFixing] = useState<boolean>(false);
  const [generationStatus, setGenerationStatus] = useState<string | null>(null);
  const [autoFixEnabled, setAutoFixEnabled] = useState<boolean>(true);
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [isProjectsOpen, setIsProjectsOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isFullscreenOpen, setIsFullscreenOpen] = useState<boolean>(false);
  const [isDmOpen, setIsDmOpen] = useState<boolean>(false);
  const [isPlayStoreOpen, setIsPlayStoreOpen] = useState<boolean>(false);

  const [dmThreads, setDmThreads] = useState<DirectThread[]>(() =>
    loadDirectThreads()
  );

  // Incoming call state
  const [callStatus, setCallStatus] = useState<CallStatus>("idle");
  const [activeCall, setActiveCall] = useState<IncomingCallInfo | null>(null);
  const [isRingMuted, setIsRingMuted] = useState<boolean>(false);
  const [isMicMuted, setIsMicMuted] = useState<boolean>(false);
  const [audioBlocked, setAudioBlocked] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [callNotice, setCallNotice] = useState<string | null>(null);

  const callerIndexRef = useRef(0);
  const noticeTimeoutRef = useRef<number | null>(null);
  const scheduledCallTimeoutRef = useRef<number | null>(null);
  const dmReplyTimeoutRef = useRef<number | null>(null);
  const runtimeAutoFixedRef = useRef<boolean>(false);

  const showNotice = useCallback((message: string) => {
    if (noticeTimeoutRef.current !== null) {
      window.clearTimeout(noticeTimeoutRef.current);
    }
    setCallNotice(message);
    noticeTimeoutRef.current = window.setTimeout(() => {
      setCallNotice(null);
      noticeTimeoutRef.current = null;
    }, 2600);
  }, []);

  const triggerIncomingCall = useCallback(
    (override?: Partial<Omit<IncomingCallInfo, "id">>) => {
      const sample = SAMPLE_CALLERS[callerIndexRef.current % SAMPLE_CALLERS.length];
      callerIndexRef.current += 1;

      const incoming: IncomingCallInfo = {
        id: createId("call"),
        callerName: override?.callerName?.trim() || sample.callerName,
        callerRole: override?.callerRole?.trim() || sample.callerRole,
        callerNumber: override?.callerNumber?.trim() || sample.callerNumber,
      };

      setActiveCall(incoming);
      setCallStatus("ringing");
      setIsRingMuted(false);
      setIsMicMuted(false);
      setElapsedSeconds(0);
      setCallNotice(null);

      ringtone.start({
        muted: false,
        onAudioBlocked: (blocked) => setAudioBlocked(blocked),
      });
    },
    []
  );

  const handleScheduleCallIn5s = useCallback(() => {
    if (scheduledCallTimeoutRef.current !== null) {
      window.clearTimeout(scheduledCallTimeoutRef.current);
    }
    showNotice("Incoming call scheduled in 5 seconds");
    scheduledCallTimeoutRef.current = window.setTimeout(() => {
      scheduledCallTimeoutRef.current = null;
      triggerIncomingCall();
    }, 5000);
  }, [showNotice, triggerIncomingCall]);

  const handleAcceptCall = () => {
    ringtone.stop();
    ringtone.playAcceptChime();
    setAudioBlocked(false);
    setElapsedSeconds(0);
    setCallStatus("connected");
  };

  const handleRejectCall = () => {
    ringtone.stop();
    setAudioBlocked(false);
    setCallStatus("idle");
    setActiveCall(null);
    showNotice("Call declined");
  };

  const handleToggleMuteRing = () => {
    setIsRingMuted((prev) => {
      const next = !prev;
      ringtone.setMuted(next);
      return next;
    });
  };

  const handleUnlockAudio = () => {
    ringtone.setMuted(false);
    setIsRingMuted(false);
    setAudioBlocked(false);
  };

  const handleEndCall = () => {
    ringtone.stop();
    const durationText = formatCallNoticeDuration(elapsedSeconds);
    setCallStatus("idle");
    setActiveCall(null);
    setElapsedSeconds(0);
    showNotice(`Call ended · ${durationText}`);
  };

  // Active call duration timer
  useEffect(() => {
    if (callStatus !== "connected") return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [callStatus]);

  // Listen for incoming call events while the app is open
  useEffect(() => {
    const handleCustomEvent = (event: Event) => {
      const detail = (event as CustomEvent<Partial<IncomingCallInfo>>).detail;
      triggerIncomingCall(detail);
    };

    const handleWindowMessage = (event: MessageEvent) => {
      const payload = event.data;
      if (!payload || typeof payload !== "object") return;
      if (payload.type === "INCOMING_CALL") {
        triggerIncomingCall({
          callerName: typeof payload.callerName === "string" ? payload.callerName : undefined,
          callerRole: typeof payload.callerRole === "string" ? payload.callerRole : undefined,
          callerNumber: typeof payload.callerNumber === "string" ? payload.callerNumber : undefined,
        });
      } else if (payload.type === "PREVIEW_RUNTIME_ERROR" && typeof payload.message === "string") {
        const msg = payload.message.trim();
        if (msg) {
          setRuntimeErrors((prev) => (prev.includes(msg) ? prev : [...prev, msg]));
        }
      }
    };

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel("ai-app-maker-calls");
      channel.onmessage = (event) => {
        const payload = event.data;
        if (payload && typeof payload === "object" && payload.type === "INCOMING_CALL") {
          triggerIncomingCall({
            callerName: typeof payload.callerName === "string" ? payload.callerName : undefined,
            callerRole: typeof payload.callerRole === "string" ? payload.callerRole : undefined,
            callerNumber: typeof payload.callerNumber === "string" ? payload.callerNumber : undefined,
          });
        }
      };
    }

    (
      window as unknown as {
        triggerIncomingCall?: (info?: Partial<Omit<IncomingCallInfo, "id">>) => void;
      }
    ).triggerIncomingCall = triggerIncomingCall;

    window.addEventListener("ai-app-maker:incoming-call", handleCustomEvent);
    window.addEventListener("message", handleWindowMessage);

    return () => {
      window.removeEventListener("ai-app-maker:incoming-call", handleCustomEvent);
      window.removeEventListener("message", handleWindowMessage);
      delete (
        window as unknown as {
          triggerIncomingCall?: (info?: Partial<Omit<IncomingCallInfo, "id">>) => void;
        }
      ).triggerIncomingCall;
      if (channel) {
        channel.close();
      }
      if (noticeTimeoutRef.current !== null) {
        window.clearTimeout(noticeTimeoutRef.current);
      }
      if (scheduledCallTimeoutRef.current !== null) {
        window.clearTimeout(scheduledCallTimeoutRef.current);
      }
      if (dmReplyTimeoutRef.current !== null) {
        window.clearTimeout(dmReplyTimeoutRef.current);
      }
      ringtone.stop();
    };
  }, [triggerIncomingCall]);

  const unreadMessages = dmThreads.reduce((sum, t) => sum + t.unread, 0);

  const handleMarkThreadRead = useCallback((threadId: string) => {
    setDmThreads((prev) => {
      const target = prev.find((t) => t.id === threadId);
      if (!target || target.unread === 0) return prev;
      const next = prev.map((t) =>
        t.id === threadId ? { ...t, unread: 0 } : t
      );
      saveDirectThreads(next);
      return next;
    });
  }, []);

  const handleCreateDirectThread = useCallback(
    (contactName: string, contactNumber: string): string => {
      const newId = createId("dm");
      const newThread: DirectThread = {
        id: newId,
        contactName,
        contactRole: "Direct Message",
        contactNumber,
        unread: 0,
        messages: [],
      };
      setDmThreads((prev) => {
        const next = [newThread, ...prev];
        saveDirectThreads(next);
        return next;
      });
      return newId;
    },
    []
  );

  const handleSendDirectMessage = useCallback(
    (threadId: string, text: string) => {
      const userMsg = {
        id: createId("msg"),
        sender: "me" as const,
        text,
        timestamp: Date.now(),
      };
      setDmThreads((prev) => {
        const next = prev.map((t) =>
          t.id === threadId
            ? { ...t, unread: 0, messages: [...t.messages, userMsg] }
            : t
        );
        saveDirectThreads(next);
        return next;
      });

      if (dmReplyTimeoutRef.current !== null) {
        window.clearTimeout(dmReplyTimeoutRef.current);
      }
      dmReplyTimeoutRef.current = window.setTimeout(() => {
        const replyMsg = {
          id: createId("msg"),
          sender: "them" as const,
          text: `Message received: "${text.slice(0, 60)}${text.length > 60 ? "..." : ""}" — ready to test anytime.`,
          timestamp: Date.now(),
        };
        setDmThreads((prev) => {
          const next = prev.map((t) =>
            t.id === threadId
              ? { ...t, messages: [...t.messages, replyMsg] }
              : t
          );
          saveDirectThreads(next);
          return next;
        });
        dmReplyTimeoutRef.current = null;
      }, 650);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.hasServerKey === "boolean") {
          setHasServerKey(data.hasServerKey);
        }
      })
      .catch(() => {
        // Ignore background health check errors
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const latestUserPrompt =
    [...history].reverse().find((m) => m.role === "user")?.content ?? "";

  const staticIssues = inspectGeneratedApp(htmlCode, latestUserPrompt);
  const runtimeIssues: AppIssue[] = runtimeErrors.map((errText, idx) => ({
    id: `runtime-${idx}`,
    severity: "error",
    title: "Runtime JavaScript error in preview",
    detail: errText,
    fixInstruction: `Fix this runtime JavaScript error inside <script>: ${errText}`,
  }));
  const detectedIssues: AppIssue[] = [...runtimeIssues, ...staticIssues];

  const performAutoFix = useCallback(
    async (params: {
      targetHtml: string;
      targetTitle: string | null;
      baseHistory: ChatMessage[];
      issuesToFix: AppIssue[];
      targetProjectId: string | null;
      userPromptContext: string;
    }) => {
      const {
        targetHtml,
        targetTitle,
        baseHistory,
        issuesToFix,
        targetProjectId,
        userPromptContext,
      } = params;
      if (!targetHtml.trim() || issuesToFix.length === 0) return;

      setIsAutoFixing(true);
      setError(null);

      const issueSummaryText = issuesToFix
        .map((issue) => `${issue.title} (${issue.detail})`)
        .join("; ");

      const noticeMessage: ChatMessage = {
        id: createId("msg"),
        role: "assistant",
        content: `Detected ${issuesToFix.length} ${
          issuesToFix.length === 1 ? "issue" : "issues"
        }: ${issueSummaryText}. Auto-fixing now...`,
        timestamp: Date.now(),
      };

      const historyWithNotice = [...baseHistory, noticeMessage];
      setHistory(historyWithNotice);

      try {
        const fixPrompt = issuesToFix
          .map((issue, i) => `${i + 1}. ${issue.title}: ${issue.fixInstruction}`)
          .join("\n");

        const data = await callGenerateApi({
          prompt: fixPrompt,
          currentHtml: targetHtml,
          isAutoFix: true,
          customApiKey,
          onProgress: (statusText) => setGenerationStatus(statusText),
        });

        const fixedHtml = data.htmlCode;
        const fixedTitle = data.appTitle.trim() || targetTitle || "Generated App";

        const remainingIssues = inspectGeneratedApp(fixedHtml, userPromptContext);
        const doneMessage: ChatMessage = {
          id: createId("msg"),
          role: "assistant",
          content:
            remainingIssues.length === 0
              ? "Auto-fix complete: all checks passed and missing parts are built."
              : `Auto-fix applied (${remainingIssues.length} minor suggestion remaining).`,
          timestamp: Date.now(),
        };

        const finalHistory = [...historyWithNotice, doneMessage];
        const projectId = targetProjectId || createId("proj");
        const now = Date.now();

        const updatedProject: Project = {
          id: projectId,
          title: fixedTitle,
          htmlCode: fixedHtml,
          history: finalHistory,
          createdAt:
            projects.find((p) => p.id === projectId)?.createdAt ?? now,
          updatedAt: now,
        };

        setRuntimeErrors([]);
        setActiveProjectId(projectId);
        saveActiveProjectId(projectId);
        setAppTitle(fixedTitle);
        setHtmlCode(fixedHtml);
        setHistory(finalHistory);

        setProjects((prev) => {
          const exists = prev.some((p) => p.id === projectId);
          const next = exists
            ? prev.map((p) => (p.id === projectId ? updatedProject : p))
            : [updatedProject, ...prev];
          next.sort((a, b) => b.updatedAt - a.updatedAt);
          saveProjects(next);
          return next;
        });
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "Auto-fix could not complete.";
        setError(msg);
      } finally {
        setIsAutoFixing(false);
      }
    },
    [customApiKey, projects]
  );

  // Automatically trigger 1 repair pass if preview reports a runtime JS error while Auto-Fix is ON
  useEffect(() => {
    if (
      runtimeErrors.length > 0 &&
      autoFixEnabled &&
      !runtimeAutoFixedRef.current &&
      !isGenerating &&
      !isAutoFixing &&
      htmlCode.trim()
    ) {
      runtimeAutoFixedRef.current = true;
      const runtimeOnly: AppIssue[] = runtimeErrors.map((errText, idx) => ({
        id: `runtime-${idx}`,
        severity: "error",
        title: "Runtime JavaScript error in preview",
        detail: errText,
        fixInstruction: `Fix this runtime JavaScript error inside <script>: ${errText}`,
      }));
      performAutoFix({
        targetHtml: htmlCode,
        targetTitle: appTitle,
        baseHistory: history,
        issuesToFix: runtimeOnly,
        targetProjectId: activeProjectId,
        userPromptContext: latestUserPrompt,
      });
    }
  }, [
    runtimeErrors,
    autoFixEnabled,
    isGenerating,
    isAutoFixing,
    htmlCode,
    appTitle,
    history,
    activeProjectId,
    latestUserPrompt,
    performAutoFix,
  ]);

  const handleSaveApiKey = (newKey: string) => {
    setCustomApiKey(newKey);
    saveCustomApiKey(newKey);
    setError(null);
  };

  const handleNewApp = () => {
    setActiveProjectId(null);
    saveActiveProjectId(null);
    setAppTitle(null);
    setHtmlCode("");
    setHistory([]);
    setPrompt("");
    setError(null);
    setRuntimeErrors([]);
    runtimeAutoFixedRef.current = false;
    setActiveTab("preview");
  };

  const handleSelectProject = (project: Project) => {
    setActiveProjectId(project.id);
    saveActiveProjectId(project.id);
    setAppTitle(project.title);
    setHtmlCode(project.htmlCode);
    setHistory(project.history);
    setPrompt("");
    setError(null);
    setRuntimeErrors([]);
    runtimeAutoFixedRef.current = false;
    setActiveTab("preview");
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveProjects(next);
      return next;
    });
    if (activeProjectId === id) {
      handleNewApp();
    }
  };

  const handleDownloadHtml = () => {
    if (!htmlCode.trim()) return;
    const slug = (appTitle || "ai-app-maker")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const filename = `${slug || "generated-app"}.html`;
    const blob = new Blob([htmlCode], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleGenerate = async () => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isGenerating || isAutoFixing) return;

    if (credits <= 0 && !customApiKey) {
      setError("You have used all 10 free credits. Tap Settings to add your Gemini API key.");
      return;
    }

    if (!hasServerKey && !customApiKey) {
      setError("Gemini API key needed. Tap Open Settings below and paste your Gemini API key.");
      return;
    }

    setError(null);
    setRuntimeErrors([]);
    runtimeAutoFixedRef.current = false;
    setGenerationStatus("Connecting...");
    setIsGenerating(true);

    const userMessage: ChatMessage = {
      id: createId("msg"),
      role: "user",
      content: trimmedPrompt,
      timestamp: Date.now(),
    };

    const previousHistory = history;
    const optimisticHistory = [...previousHistory, userMessage];
    setHistory(optimisticHistory);

    try {
      const data = await callGenerateApi({
        prompt: trimmedPrompt,
        currentHtml: htmlCode,
        history: previousHistory.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        customApiKey,
        onProgress: (statusText) => setGenerationStatus(statusText),
      });

      const generatedTitle = data.appTitle.trim() || appTitle || "Generated App";
      const generatedSummary = data.summary.trim() || "Your application has been updated.";
      const generatedHtml = data.htmlCode;

      const assistantMessage: ChatMessage = {
        id: createId("msg"),
        role: "assistant",
        content: generatedSummary,
        timestamp: Date.now(),
      };

      const nextHistory = [...optimisticHistory, assistantMessage];
      const now = Date.now();
      const projectId = activeProjectId || createId("proj");

      const updatedProject: Project = {
        id: projectId,
        title: generatedTitle,
        htmlCode: generatedHtml,
        history: nextHistory,
        createdAt:
          projects.find((p) => p.id === projectId)?.createdAt ?? now,
        updatedAt: now,
      };

      setActiveProjectId(projectId);
      saveActiveProjectId(projectId);
      setAppTitle(generatedTitle);
      setHtmlCode(generatedHtml);
      setHistory(nextHistory);
      setPrompt("");

      if (!htmlCode) {
        setActiveTab("preview");
      }

      setProjects((prev) => {
        const exists = prev.some((p) => p.id === projectId);
        const next = exists
          ? prev.map((p) => (p.id === projectId ? updatedProject : p))
          : [updatedProject, ...prev];
        next.sort((a, b) => b.updatedAt - a.updatedAt);
        saveProjects(next);
        return next;
      });

      if (!customApiKey) {
        setCredits((prev) => {
          const nextCredits = Math.max(0, (Number.isFinite(prev) ? prev : INITIAL_FREE_CREDITS) - 1);
          saveCredits(nextCredits);
          return nextCredits;
        });
      }

      setIsGenerating(false);

      // Automatic quality & feature check after generation
      const foundIssues = inspectGeneratedApp(generatedHtml, trimmedPrompt);
      const criticalIssues = foundIssues.filter((i) => i.severity === "error");
      if (autoFixEnabled && criticalIssues.length > 0) {
        await performAutoFix({
          targetHtml: generatedHtml,
          targetTitle: generatedTitle,
          baseHistory: nextHistory,
          issuesToFix: criticalIssues,
          targetProjectId: projectId,
          userPromptContext: trimmedPrompt,
        });
      }
    } catch (err: unknown) {
      setHistory(previousHistory);
      const rawMessage =
        err instanceof Error ? err.message : "Something went wrong while generating your app.";
      const friendlyMessage =
        rawMessage.toLowerCase().includes("failed to fetch") ||
        rawMessage.toLowerCase().includes("networkerror")
          ? "Could not reach /api/generate. Check your internet connection or make sure your latest code (including api/generate.ts and vercel.json) is deployed."
          : rawMessage;
      setError(friendlyMessage);
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        credits={credits}
        projectCount={projects.length}
        unreadMessages={unreadMessages}
        hasCustomKey={Boolean(customApiKey)}
        isCallActive={callStatus !== "idle"}
        onTriggerCall={() => triggerIncomingCall()}
        onOpenMessages={() => setIsDmOpen(true)}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="flex-1 flex flex-col lg:flex-row min-h-0">
        <PromptPanel
          prompt={prompt}
          onPromptChange={setPrompt}
          onGenerate={handleGenerate}
          onNewApp={handleNewApp}
          onOpenSettings={() => setIsSettingsOpen(true)}
          history={history}
          activeTitle={appTitle}
          hasGeneratedApp={Boolean(htmlCode.trim())}
          isGenerating={isGenerating}
          isAutoFixing={isAutoFixing}
          generationStatus={generationStatus}
          autoFixEnabled={autoFixEnabled}
          onToggleAutoFix={() => setAutoFixEnabled((prev) => !prev)}
          onAutoFixNow={() =>
            performAutoFix({
              targetHtml: htmlCode,
              targetTitle: appTitle,
              baseHistory: history,
              issuesToFix: detectedIssues,
              targetProjectId: activeProjectId,
              userPromptContext: latestUserPrompt,
            })
          }
          detectedIssues={detectedIssues}
          error={error}
          credits={credits}
          hasCustomKey={Boolean(customApiKey)}
          hasServerKey={hasServerKey}
        />

        <PreviewPanel
          htmlCode={htmlCode}
          appTitle={appTitle}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          viewport={viewport}
          onViewportChange={setViewport}
          onDownloadHtml={handleDownloadHtml}
          onOpenPlayStore={() => setIsPlayStoreOpen(true)}
          onOpenFullscreen={() => setIsFullscreenOpen(true)}
          onPickStarter={(starterPrompt) => setPrompt(starterPrompt)}
          isGenerating={isGenerating || isAutoFixing}
        />
      </main>

      <ProjectsModal
        isOpen={isProjectsOpen}
        projects={projects}
        activeProjectId={activeProjectId}
        onClose={() => setIsProjectsOpen(false)}
        onSelectProject={handleSelectProject}
        onDeleteProject={handleDeleteProject}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        currentApiKey={customApiKey}
        hasServerKey={hasServerKey}
        credits={credits}
        onClose={() => setIsSettingsOpen(false)}
        onSaveApiKey={handleSaveApiKey}
        onTriggerCallNow={() => triggerIncomingCall()}
        onScheduleCallIn5s={handleScheduleCallIn5s}
      />

      <FullscreenModal
        isOpen={isFullscreenOpen}
        htmlCode={htmlCode}
        appTitle={appTitle}
        onClose={() => setIsFullscreenOpen(false)}
        onDownloadHtml={handleDownloadHtml}
      />

      <DirectMessageModal
        isOpen={isDmOpen}
        threads={dmThreads}
        onClose={() => setIsDmOpen(false)}
        onSendMessage={handleSendDirectMessage}
        onCreateThread={handleCreateDirectThread}
        onMarkThreadRead={handleMarkThreadRead}
        onCallContact={(callerName, callerRole, callerNumber) =>
          triggerIncomingCall({ callerName, callerRole, callerNumber })
        }
      />

      <PlayStoreModal
        isOpen={isPlayStoreOpen}
        htmlCode={htmlCode}
        appTitle={appTitle}
        onClose={() => setIsPlayStoreOpen(false)}
      />

      <IncomingCallOverlay
        callStatus={callStatus}
        activeCall={activeCall}
        isRingMuted={isRingMuted}
        isMicMuted={isMicMuted}
        audioBlocked={audioBlocked}
        elapsedSeconds={elapsedSeconds}
        callNotice={callNotice}
        onAccept={handleAcceptCall}
        onReject={handleRejectCall}
        onToggleMuteRing={handleToggleMuteRing}
        onToggleMuteMic={() => setIsMicMuted((prev) => !prev)}
        onEndCall={handleEndCall}
        onUnlockAudio={handleUnlockAudio}
      />
    </div>
  );
}
