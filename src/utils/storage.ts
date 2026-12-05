import type { DirectThread, Project } from "../types.ts";

const PROJECTS_KEY = "ai_app_maker_projects_v1";
const CREDITS_KEY = "ai_app_maker_credits_v1";
const API_KEY_STORAGE = "ai_app_maker_gemini_key_v1";
const ACTIVE_PROJECT_KEY = "ai_app_maker_active_id_v1";
const DM_THREADS_KEY = "ai_app_maker_dms_v1";

export const INITIAL_FREE_CREDITS = 10;

const DEFAULT_DM_THREADS: DirectThread[] = [
  {
    id: "dm_aarav",
    contactName: "Aarav Sharma",
    contactRole: "Product Support",
    contactNumber: "+91 98765 43210",
    unread: 1,
    messages: [
      {
        id: "m_1",
        sender: "them",
        text: "Namaste! Need any help setting up your Play Store app or direct messaging?",
        timestamp: Date.now() - 1000 * 60 * 14,
      },
    ],
  },
  {
    id: "dm_priya",
    contactName: "Priya Verma",
    contactRole: "Ride Dispatch",
    contactNumber: "+91 98112 77420",
    unread: 0,
    messages: [
      {
        id: "m_2",
        sender: "them",
        text: "Your booking module preview looks great. Message here anytime for quick testing.",
        timestamp: Date.now() - 1000 * 60 * 55,
      },
    ],
  },
  {
    id: "dm_rohan",
    contactName: "Rohan Mehta",
    contactRole: "Client Inquiry",
    contactNumber: "+91 99204 51890",
    unread: 0,
    messages: [],
  },
];

export function loadDirectThreads(): DirectThread[] {
  try {
    const raw = localStorage.getItem(DM_THREADS_KEY);
    if (!raw) return DEFAULT_DM_THREADS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_DM_THREADS;
    return parsed as DirectThread[];
  } catch {
    return DEFAULT_DM_THREADS;
  }
}

export function saveDirectThreads(threads: DirectThread[]): void {
  try {
    localStorage.setItem(DM_THREADS_KEY, JSON.stringify(threads));
  } catch {
    // Ignore storage errors
  }
}

export function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is Project =>
        Boolean(p) &&
        typeof p.id === "string" &&
        typeof p.title === "string" &&
        typeof p.htmlCode === "string" &&
        Array.isArray(p.history)
    );
  } catch {
    return [];
  }
}

export function saveProjects(projects: Project[]): void {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadCredits(): number {
  try {
    const raw = localStorage.getItem(CREDITS_KEY);
    if (raw === null) return INITIAL_FREE_CREDITS;
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) return INITIAL_FREE_CREDITS;
    return Math.floor(num);
  } catch {
    return INITIAL_FREE_CREDITS;
  }
}

export function saveCredits(credits: number): void {
  try {
    localStorage.setItem(CREDITS_KEY, String(Math.max(0, Math.floor(credits))));
  } catch {
    // Ignore storage errors
  }
}

export function loadCustomApiKey(): string {
  try {
    return (localStorage.getItem(API_KEY_STORAGE) || "").trim();
  } catch {
    return "";
  }
}

export function saveCustomApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(API_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(API_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function saveActiveProjectId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_PROJECT_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_PROJECT_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
