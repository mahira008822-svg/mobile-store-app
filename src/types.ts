export type ActiveTab = "preview" | "code";

export type ViewportSize = "desktop" | "tablet" | "mobile";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface Project {
  id: string;
  title: string;
  htmlCode: string;
  history: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface StarterTemplate {
  id: string;
  label: string;
  prompt: string;
}

export type CallStatus = "idle" | "ringing" | "connected";

export interface IncomingCallInfo {
  id: string;
  callerName: string;
  callerRole: string;
  callerNumber: string;
}

export interface DirectMessage {
  id: string;
  sender: "me" | "them";
  text: string;
  timestamp: number;
}

export interface DirectThread {
  id: string;
  contactName: string;
  contactRole: string;
  contactNumber: string;
  unread: number;
  messages: DirectMessage[];
}


