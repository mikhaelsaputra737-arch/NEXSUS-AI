"use client";

import * as React from "react";
import {
  Check,
  Copy,
  Sparkles,
  User,
  Volume2,
  Loader2,
  ExternalLink,
  Search,
  X,
} from "lucide-react";
import { Markdown } from "@/components/chat/markdown";
import { cn } from "@/lib/utils";
import type { Message } from "@/store/chat-store";

function MessageActions({ content }: { content: string }) {
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      {copied ? (
        <>
          <Check className="size-3 text-emerald-500" />
          Tersalin
        </>
      ) : (
        <>
          <Copy className="size-3" />
          Salin
        </>
      )}
    </button>
  );
}

function SpeakButton({ text }: { text: string }) {
  const [state, setState] = React.useState<"idle" | "loading" | "playing">(
    "idle"
  );
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  const speak = async () => {
    if (state === "playing") {
      audioRef.current?.pause();
      audioRef.current = null;
      setState("idle");
      return;
    }
    if (!text.trim()) return;
    setState("loading");
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("TTS gagal");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setState("idle");
      audio.onerror = () => setState("idle");
      await audio.play();
      setState("playing");
    } catch {
      setState("idle");
    }
  };

  React.useEffect(() => {
    return () => {
      audioRef.current?.pause();
      URL.revokeObjectURL(audioRef.current?.src || "");
    };
  }, []);

  return (
    <button
      type="button"
      onClick={speak}
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      {state === "loading" ? (
        <Loader2 className="size-3 animate-spin" />
      ) : (
        <Volume2
          className={cn("size-3", state === "playing" && "text-emerald-500")}
        />
      )}
      {state === "playing" ? "Berhenti" : "Dengar"}
    </button>
  );
}

function SearchResults({ results }: { results: NonNullable<Message["search"]> }) {
  const [open, setOpen] = React.useState(true);
  if (!results.length) return null;
  return (
    <div className="mb-2 overflow-hidden rounded-xl border border-border bg-muted/30">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground hover:bg-muted/50"
      >
        <Search className="size-3.5 text-emerald-500" />
        {results.length} sumber web
        <span className="ml-auto text-[10px] font-normal">
          {open ? "Sembunyikan" : "Tampilkan"}
        </span>
      </button>
      {open && (
        <ul className="max-h-44 space-y-1.5 overflow-y-auto px-3 pb-2 scrollbar-thin">
          {results.map((r, i) => (
            <li key={i} className="text-[11px] leading-snug">
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-1.5"
              >
                <span className="mt-0.5 font-mono text-[9px] text-emerald-600 dark:text-emerald-400">
                  [{i + 1}]
                </span>
                <span className="min-w-0">
                  <span className="block font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                    {r.title || r.host}
                  </span>
                  {r.snippet && (
                    <span className="block text-muted-foreground line-clamp-2">
                      {r.snippet}
                    </span>
                  )}
                  <span className="mt-0.5 flex items-center gap-1 text-[9px] text-muted-foreground/70">
                    <ExternalLink className="size-2.5" />
                    {r.host}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-1.5">
      <span className="typing-dot size-2 rounded-full bg-emerald-500" />
      <span className="typing-dot size-2 rounded-full bg-emerald-500" />
      <span className="typing-dot size-2 rounded-full bg-emerald-500" />
    </div>
  );
}

export function ChatMessage({
  message,
  isStreaming,
}: {
  message: Message;
  isStreaming: boolean;
}) {
  const isUser = message.role === "user";
  const isEmptyAssistant = !isUser && message.content.length === 0 && !message.image;
  const [imgOpen, setImgOpen] = React.useState(false);

  return (
    <div
      className={cn(
        "animate-msg-in flex w-full gap-3 px-4 py-5 md:px-6",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-600 text-white shadow-sm">
          <Sparkles className="size-4" />
        </div>
      )}

      <div
        className={cn(
          "flex min-w-0 max-w-[85%] flex-col gap-1.5 sm:max-w-[78%]",
          isUser && "items-end"
        )}
      >
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">
            {isUser ? "Anda" : "NEXORA"}
          </span>
          {!isUser && (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Nexus
            </span>
          )}
          {message.searched && (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-border bg-muted/60 px-1.5 py-px text-[9px] font-medium">
              <Search className="size-2.5 text-emerald-500" />
              web
            </span>
          )}
        </div>

        {/* User image attachments */}
        {isUser && message.attachments && message.attachments.length > 0 && (
          <div className="mb-1 flex flex-wrap justify-end gap-2">
            {message.attachments.map((a) => (
              <img
                key={a.id}
                src={a.dataUrl}
                alt={a.name}
                className="h-28 w-28 rounded-xl border border-border object-cover"
              />
            ))}
          </div>
        )}

        {/* Assistant search results */}
        {!isUser && message.search && message.search.length > 0 && (
          <SearchResults results={message.search} />
        )}

        <div
          className={cn(
            "rounded-2xl border px-4 py-3",
            isUser
              ? "rounded-tr-sm border-emerald-500/30 bg-emerald-500/10 text-foreground"
              : "rounded-tl-sm border-border nexora-glass"
          )}
        >
          {isEmptyAssistant ? (
            <TypingDots />
          ) : message.image ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setImgOpen(true)}
                className="block overflow-hidden rounded-xl border border-border"
              >
                <img
                  src={message.image.dataUrl}
                  alt={message.image.prompt}
                  className="max-h-80 w-full object-contain bg-muted/30"
                />
              </button>
              {message.content && (
                <p className="text-xs text-muted-foreground">{message.content}</p>
              )}
              <a
                href={message.image.dataUrl}
                download={`nexora-${Date.now()}.png`}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium hover:bg-accent"
              >
                <Copy className="size-3" />
                Unduh gambar
              </a>
            </div>
          ) : isUser ? (
            <p className="whitespace-pre-wrap break-words text-sm leading-7">
              {message.content}
            </p>
          ) : (
            <div className={cn(isStreaming && "stream-caret")}>
              <Markdown content={message.content} />
            </div>
          )}
        </div>

        {/* Actions */}
        {!isUser && !isEmptyAssistant && !isStreaming && (
          <div className="flex items-center gap-1">
            <MessageActions content={message.content} />
            {!message.image && <SpeakButton text={message.content} />}
          </div>
        )}
      </div>

      {isUser && (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
          <User className="size-4" />
        </div>
      )}

      {/* Image lightbox */}
      {imgOpen && message.image && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setImgOpen(false)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 flex size-9 items-center justify-center rounded-full bg-background/80 text-foreground hover:bg-background"
            aria-label="Tutup"
          >
            <X className="size-5" />
          </button>
          <img
            src={message.image.dataUrl}
            alt={message.image.prompt}
            className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
