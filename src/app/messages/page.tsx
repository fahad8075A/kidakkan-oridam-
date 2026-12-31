"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, MessageSquare, Send } from "lucide-react";
import { formatRelativeTime, getInitials } from "@/lib/format";
import { useApp } from "@/components/Providers";
import { EmptyState, LoadingSpinner } from "@/components/States";

interface ConvoItem {
  id: string;
  updatedAt: string;
  unread: boolean;
  property: {
    id: string;
    title: string;
    city: string;
    monthlyRent: number;
  } | null;
  otherUser: {
    id: string;
    name: string;
    avatarUrl: string | null;
    isVerified: boolean;
  } | null;
  lastMessage: {
    id: string;
    body: string;
    senderId: string;
    createdAt: string;
  } | null;
}

interface MessageItem {
  id: string;
  body: string;
  senderId: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
}

function MessagesContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const initialConvoId = sp.get("c");
  const { user, authLoading, refreshUser, toast } = useApp();

  const [convos, setConvos] = useState<ConvoItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialConvoId);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConvos = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/conversations", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setConvos(data.items || []);
      if (!selectedId && !initialConvoId && data.items?.length > 0 && window.innerWidth >= 768) {
        setSelectedId(data.items[0].id);
      }
    } finally {
      setLoadingConvos(false);
    }
  }, [user, selectedId, initialConvoId]);

  const loadMessages = useCallback(async (cid: string, silent = false) => {
    if (!silent) setLoadingMsgs(true);
    try {
      const res = await fetch(`/api/conversations/${cid}/messages`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages || []);
      refreshUser();
    } finally {
      if (!silent) setLoadingMsgs(false);
    }
  }, [refreshUser]);

  useEffect(() => {
    if (!authLoading && user) {
      loadConvos();
    } else if (!authLoading) {
      setLoadingConvos(false);
    }
  }, [authLoading, user, loadConvos]);

  useEffect(() => {
    if (selectedId && user) {
      loadMessages(selectedId);
      const interval = window.setInterval(() => {
        loadMessages(selectedId, true);
      }, 6000);
      return () => window.clearInterval(interval);
    }
  }, [selectedId, user, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-md px-5 py-16">
        <EmptyState
          title="Sign in to view your messages"
          description="Chat directly with hosts and potential roommates inside KIDAKKAN ORIDAM."
          action={
            <Link href="/auth?next=/messages" className="btn-primary">
              Login · Sign up
            </Link>
          }
        />
      </div>
    );
  }

  const activeConvo = convos.find((c) => c.id === selectedId) || null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !draft.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/conversations/${selectedId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: draft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send");
      setMessages((prev) => [...prev, data.message]);
      setDraft("");
      loadConvos();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not send message", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-5 md:px-14 md:py-8">
      <div className="card-surface flex h-[calc(100vh-195px)] min-h-[500px] overflow-hidden md:h-[640px]">
        {/* Left Inbox */}
        <aside
          className={`flex w-full flex-col border-r border-[#EEEEEE] md:w-[320px] md:shrink-0 ${
            selectedId ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="border-b border-[#EEEEEE] px-5 py-4">
            <h1 className="text-lg font-bold text-[#171717]">Messages</h1>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingConvos ? (
              <LoadingSpinner label="Loading chats..." />
            ) : convos.length === 0 ? (
              <div className="flex flex-col items-center gap-2 p-8 text-center">
                <MessageSquare className="h-7 w-7 text-[#C81E32]" />
                <div className="text-sm font-bold text-[#171717]">No messages yet</div>
                <p className="text-xs text-[#6B6B6B]">
                  Contact a host from any room listing to start chatting.
                </p>
                <Link href="/explore" className="btn-outline mt-2 min-h-[38px] text-xs">
                  Explore rooms
                </Link>
              </div>
            ) : (
              convos.map((c) => {
                const active = c.id === selectedId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(c.id);
                      router.replace(`/messages?c=${c.id}`, { scroll: false });
                    }}
                    className={`flex w-full items-start gap-3 border-b border-[#F4F4F4] px-4 py-3.5 text-left transition ${
                      active ? "bg-[#FFF0F1]" : "hover:bg-[#FAFAFA]"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFD9DC] text-xs font-bold text-[#C81E32]">
                      {getInitials(c.otherUser?.name || "?")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-[#171717]">
                          {c.otherUser?.name || "User"}
                        </span>
                        {c.lastMessage && (
                          <span className="shrink-0 text-[10px] text-[#6B6B6B]">
                            {formatRelativeTime(c.lastMessage.createdAt)}
                          </span>
                        )}
                      </div>
                      {c.property && (
                        <div className="truncate text-[11px] font-medium text-[#C81E32]">
                          {c.property.title}
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-[#6B6B6B]">
                          {c.lastMessage?.body || "Start the conversation"}
                        </p>
                        {c.unread && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#C81E32]" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Chat Thread */}
        <section
          className={`flex flex-1 flex-col bg-[#FAFAFA] ${
            selectedId ? "flex" : "hidden md:flex"
          }`}
        >
          {!selectedId ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-[#6B6B6B]">
              Select a conversation to read and send messages.
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-[#EEEEEE] bg-white px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Back to inbox"
                  className="rounded-lg p-1 text-[#171717] hover:bg-[#FFF0F1] md:hidden"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF0F1] text-xs font-bold text-[#C81E32]">
                  {getInitials(activeConvo?.otherUser?.name || "U")}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-[#171717]">
                    {activeConvo?.otherUser?.name || "Conversation"}
                  </div>
                  {activeConvo?.property && (
                    <Link
                      href={`/rooms/${activeConvo.property.id}`}
                      className="truncate text-xs font-medium text-[#C81E32] hover:underline"
                    >
                      {activeConvo.property.title}
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4 md:p-5">
                {loadingMsgs ? (
                  <LoadingSpinner label="Loading messages..." />
                ) : messages.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#6B6B6B]">
                    No messages yet. Say hello!
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderId === user?.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                            isMine
                              ? "rounded-br-sm bg-[#C81E32] text-white"
                              : "rounded-bl-sm bg-white text-[#171717]"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                          <div
                            className={`mt-1 text-[10px] ${
                              isMine ? "text-white/75" : "text-[#6B6B6B]"
                            }`}
                          >
                            {formatRelativeTime(m.createdAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-[#EEEEEE] bg-white p-3"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="input-field h-11 flex-1"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  aria-label="Send message"
                  className="btn-primary min-h-[44px] px-4"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Opening inbox..." />}>
      <MessagesContent />
    </Suspense>
  );
}
