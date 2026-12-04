"use client";

import * as React from "react";
import { ArrowDown } from "lucide-react";
import { ChatHeader } from "@/components/chat/header";
import { ChatSidebar } from "@/components/chat/sidebar";
import { ChatWelcome } from "@/components/chat/welcome";
import { ChatMessage } from "@/components/chat/message";
import { ChatInput } from "@/components/chat/input";
import { StatusBar } from "@/components/chat/status-bar";
import { useChatStore } from "@/store/chat-store";
import { cn } from "@/lib/utils";

export function ChatApp() {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [showJump, setShowJump] = React.useState(false);

  const conversations = useChatStore((s) => s.conversations);
  const activeId = useChatStore((s) => s.activeId);
  const isStreaming = useChatStore((s) => s.isStreaming);

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const messages = active?.messages ?? [];

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const atBottomRef = React.useRef(true);

  // Track whether the user is near the bottom of the scroll area.
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    atBottomRef.current = distance < 120;
    setShowJump(distance > 240);
  };

  // Auto-scroll while streaming, but only if the user is at the bottom.
  React.useEffect(() => {
    if (!atBottomRef.current) return;
    bottomRef.current?.scrollIntoView({ behavior: "auto", block: "end" });
  }, [messages, isStreaming]);

  // Reset jump-button visibility when the active conversation changes.
  // Using the render-time "adjust state when a prop changes" pattern
  // (React-recommended) instead of setState-in-effect to satisfy the
  // stricter react-hooks/set-state-in-effect rule.
  const [prevActiveId, setPrevActiveId] = React.useState(activeId);
  if (activeId !== prevActiveId) {
    setPrevActiveId(activeId);
    setShowJump(false);
  }

  // Scroll to the bottom instantly when switching conversations, and
  // reset the "at bottom" ref (refs must be mutated in effects, not render).
  React.useEffect(() => {
    atBottomRef.current = true;
    requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: "auto", block: "end" });
    });
  }, [activeId]);

  const jumpToBottom = () => {
    atBottomRef.current = true;
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      <ChatSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <ChatHeader onToggleSidebar={() => setSidebarOpen(true)} />

        <main className="relative flex min-h-0 flex-1 flex-col">
          <div
            ref={scrollRef}
            onScroll={onScroll}
            className="scrollbar-thin chat-grid-bg relative flex-1 overflow-y-auto"
          >
            {messages.length === 0 ? (
              <ChatWelcome />
            ) : (
              <div className="mx-auto w-full max-w-3xl pb-6">
                {messages.map((m) => (
                  <ChatMessage
                    key={m.id}
                    message={m}
                    isStreaming={
                      isStreaming &&
                      m.role === "assistant" &&
                      m.id === messages[messages.length - 1]?.id
                    }
                  />
                ))}
                <div ref={bottomRef} className="h-1" />
              </div>
            )}
          </div>

          {/* Jump to bottom */}
          <button
            type="button"
            onClick={jumpToBottom}
            className={cn(
              "absolute bottom-4 left-1/2 z-10 flex size-9 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-md transition-all hover:bg-accent",
              showJump ? "opacity-100" : "pointer-events-none opacity-0"
            )}
            aria-label="Lompat ke bawah"
          >
            <ArrowDown className="size-4" />
          </button>
        </main>

        <ChatInput />
        <StatusBar />
      </div>
    </div>
  );
}
