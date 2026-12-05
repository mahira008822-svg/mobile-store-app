import { useEffect, useRef, useState } from "react";
import { MessageSquare, PhoneIncoming, Plus, Search, Send, X } from "lucide-react";
import type { DirectThread } from "../types.ts";

interface DirectMessageModalProps {
  isOpen: boolean;
  threads: DirectThread[];
  onClose: () => void;
  onSendMessage: (threadId: string, text: string) => void;
  onCreateThread: (contactName: string, contactNumber: string) => string;
  onMarkThreadRead: (threadId: string) => void;
  onCallContact: (contactName: string, contactRole: string, contactNumber: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "DM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DirectMessageModal({
  isOpen,
  threads,
  onClose,
  onSendMessage,
  onCreateThread,
  onMarkThreadRead,
  onCallContact,
}: DirectMessageModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    threads[0]?.id ?? null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newNumber, setNewNumber] = useState("");
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && !selectedId && threads[0]) {
      setSelectedId(threads[0].id);
    }
  }, [isOpen, selectedId, threads]);

  const activeThread =
    threads.find((t) => t.id === selectedId) ?? threads[0] ?? null;

  useEffect(() => {
    if (isOpen && activeThread && activeThread.unread > 0) {
      onMarkThreadRead(activeThread.id);
    }
  }, [isOpen, activeThread, onMarkThreadRead]);

  useEffect(() => {
    if (isOpen) {
      endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, activeThread?.messages.length]);

  if (!isOpen) return null;

  const filteredThreads = threads.filter((t) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t.contactName.toLowerCase().includes(q) ||
      t.contactNumber.toLowerCase().includes(q)
    );
  });

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed || !activeThread) return;
    onSendMessage(activeThread.id, trimmed);
    setDraft("");
  };

  const handleCreate = () => {
    const name = newName.trim();
    if (!name) return;
    const id = onCreateThread(name, newNumber.trim() || "Direct Contact");
    setSelectedId(id);
    setNewName("");
    setNewNumber("");
    setShowNewForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dm-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-4xl h-[82vh] max-h-[680px] flex flex-col shadow-xl overflow-hidden">
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-600" />
            <h2
              id="dm-modal-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Direct Messages
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Message</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Direct Messages"
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* New Contact Bar */}
        {showNewForm && (
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Contact name (e.g. Kabir Khan)"
              className="flex-1 min-w-[160px] px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <input
              type="text"
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              placeholder="Phone or @handle (optional)"
              className="flex-1 min-w-[140px] px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="button"
              onClick={handleCreate}
              disabled={!newName.trim()}
              className="px-3.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Start Chat
            </button>
          </div>
        )}

        {/* Body Split */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          {/* Threads List */}
          <div className="w-full sm:w-72 shrink-0 border-b sm:border-b-0 sm:border-r border-slate-200 flex flex-col min-h-0 max-h-48 sm:max-h-none">
            <div className="p-3 border-b border-slate-200">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search people..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredThreads.map((thread) => {
                const isSelected = activeThread?.id === thread.id;
                const lastMsg = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(thread.id);
                      if (thread.unread > 0) {
                        onMarkThreadRead(thread.id);
                      }
                    }}
                    className={`w-full text-left px-3.5 py-3 flex items-start gap-2.5 transition-colors cursor-pointer ${
                      isSelected ? "bg-blue-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                      {getInitials(thread.contactName)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {thread.contactName}
                        </span>
                        {thread.unread > 0 && (
                          <span className="text-[11px] font-semibold text-blue-600 tabular-nums shrink-0">
                            {thread.unread} new
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {lastMsg ? lastMsg.text : "No messages yet"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Conversation */}
          <div className="flex-1 min-w-0 flex flex-col bg-slate-50/60">
            {activeThread ? (
              <>
                {/* Conversation Header */}
                <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {activeThread.contactName}
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate tabular-nums">
                      <span>{activeThread.contactRole}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeThread.contactNumber}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onCallContact(
                        activeThread.contactName,
                        activeThread.contactRole,
                        activeThread.contactNumber
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PhoneIncoming className="w-3.5 h-3.5 text-slate-500" />
                    <span>Call</span>
                  </button>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                  {activeThread.messages.length === 0 ? (
                    <div className="text-center text-xs text-slate-500 py-8">
                      Send your first direct message to {activeThread.contactName}.
                    </div>
                  ) : (
                    activeThread.messages.map((msg) => {
                      const isMe = msg.sender === "me";
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[78%] rounded-lg px-3.5 py-2 text-xs leading-relaxed border ${
                              isMe
                                ? "bg-blue-600 text-white border-blue-600"
                                : "bg-white text-slate-800 border-slate-200"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                            <div
                              className={`text-[10px] mt-1 tabular-nums ${
                                isMe ? "text-blue-100" : "text-slate-400"
                              }`}
                            >
                              {new Date(msg.timestamp).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={endOfMessagesRef} />
                </div>

                {/* Message Composer */}
                <div className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={`Message ${activeThread.contactName}...`}
                    className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={!draft.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
                Select a conversation or start a new message.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
