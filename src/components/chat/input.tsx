"use client";

import * as React from "react";
import {
  ArrowUp,
  Square,
  Paperclip,
  Mic,
  Globe,
  ImageIcon,
  Loader2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/store/chat-store";
import { useVoiceInput } from "@/hooks/use-voice-input";
import { ImageGenDialog } from "@/components/chat/image-gen-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function ChatInput() {
  const sendMessage = useChatStore((s) => s.sendMessage);
  const stopStreaming = useChatStore((s) => s.stopStreaming);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const isSearching = useChatStore((s) => s.isSearching);
  const searchMode = useChatStore((s) => s.searchMode);
  const setSearchMode = useChatStore((s) => s.setSearchMode);
  const attachments = useChatStore((s) => s.pendingAttachments);
  const addAttachment = useChatStore((s) => s.addAttachment);
  const removeAttachment = useChatStore((s) => s.removeAttachment);
  const setRecording = useChatStore((s) => s.setRecording);

  const [value, setValue] = React.useState("");
  const [imgOpen, setImgOpen] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const voice = useVoiceInput();

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [value]);

  React.useEffect(() => {
    setRecording(voice.isRecording);
  }, [voice.isRecording, setRecording]);

  const submit = () => {
    const text = value.trim();
    if (!text || isStreaming) return;
    setValue("");
    sendMessage(text);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const onMicToggle = async () => {
    if (voice.isRecording) {
      const dataUrl = await voice.stop();
      if (dataUrl) {
        try {
          const res = await fetch("/api/asr", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audio: dataUrl }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.text) {
              setValue((prev) => (prev ? prev + " " : "") + data.text);
              setTimeout(() => textareaRef.current?.focus(), 0);
            }
          }
        } catch {}
      }
    } else {
      await voice.start();
    }
  };

  const onPickFiles = () => fileRef.current?.click();

  const onFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      if (f.type.startsWith("image/")) addAttachment(f);
    }
    e.target.value = "";
  };

  const busy = isStreaming || isSearching;

  return (
    <TooltipProvider delayDuration={300}>
      <div className="border-t border-border bg-background/80 px-3 py-3 backdrop-blur-md md:px-6 md:py-4">
        <div className="mx-auto w-full max-w-3xl">
          {/* Pending image attachments */}
          {attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {attachments.map((a) => (
                <div
                  key={a.id}
                  className="relative h-16 w-16 overflow-hidden rounded-lg border border-border"
                >
                  <img
                    src={a.dataUrl}
                    alt={a.name}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeAttachment(a.id)}
                    className="absolute right-0.5 top-0.5 flex size-4 items-center justify-center rounded-full bg-background/90 text-foreground hover:bg-background"
                    aria-label="Hapus lampiran"
                  >
                    <X className="size-2.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div
            className={cn(
              "relative flex items-end gap-2 rounded-2xl border border-border nexora-glass p-2 shadow-sm transition-colors focus-within:border-emerald-500/50 focus-within:ring-2 focus-within:ring-emerald-500/20",
              busy && "opacity-90"
            )}
          >
            {/* AI toolbar */}
            <div className="flex items-center gap-0.5 pb-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={onPickFiles}
                    disabled={busy}
                    className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
                    aria-label="Lampirkan gambar"
                  >
                    <Paperclip className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Lampirkan gambar (Vision)</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={onMicToggle}
                    disabled={busy}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-lg transition-colors disabled:opacity-40",
                      voice.isRecording
                        ? "nexora-rec bg-destructive/15 text-destructive"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                    aria-label={voice.isRecording ? "Berhenti merekam" : "Input suara"}
                  >
                    {voice.isRecording ? (
                      <Mic className="size-4" />
                    ) : (
                      <Mic className="size-4" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {voice.isRecording ? "Klik untuk berhenti & transkripsi" : "Input suara (ASR)"}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setSearchMode(!searchMode)}
                    disabled={busy}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-lg transition-colors disabled:opacity-40",
                      searchMode
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                    aria-label="Mode pencarian web"
                  >
                    <Globe className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Pencarian web {searchMode ? "aktif" : "nonaktif"}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setImgOpen(true)}
                    disabled={busy}
                    className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
                    aria-label="Generasi gambar"
                  >
                    <ImageIcon className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Generasi gambar AI</TooltipContent>
              </Tooltip>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={onFiles}
            />

            <textarea
              ref={textareaRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder={
                voice.isRecording
                  ? "Mendengarkan… klik mikrofon untuk berhenti"
                  : searchMode
                  ? "Tanya dengan pencarian web aktif…"
                  : "Tulis pertanyaan, tempel gambar, atau gunakan mikrofon…"
              }
              className="scrollbar-thin max-h-[200px] flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-6 outline-none placeholder:text-muted-foreground"
              disabled={busy}
            />

            {isSearching ? (
              <button
                type="button"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-emerald-500"
                aria-label="Mencari web"
              >
                <Loader2 className="size-4 animate-spin" />
              </button>
            ) : isStreaming ? (
              <button
                type="button"
                onClick={stopStreaming}
                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:bg-accent"
                aria-label="Hentikan"
              >
                <Square className="size-4 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={!value.trim() && attachments.length === 0}
                className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Kirim"
              >
                <ArrowUp className="size-5" />
              </button>
            )}
          </div>
          <p className="mt-1.5 px-1 text-center text-[10px] text-muted-foreground">
            {voice.error ? (
              <span className="text-destructive">{voice.error}</span>
            ) : (
              <>
                <kbd className="rounded border border-border bg-muted px-1 py-px font-mono text-[9px]">
                  Enter
                </kbd>{" "}
                kirim ·{" "}
                <kbd className="rounded border border-border bg-muted px-1 py-px font-mono text-[9px]">
                  Shift+Enter
                </kbd>{" "}
                baris baru · {BRAND_MODELS}
              </>
            )}
          </p>
        </div>

        <ImageGenDialog open={imgOpen} onOpenChange={setImgOpen} />
      </div>
    </TooltipProvider>
  );
}

const BRAND_MODELS =
  "Chat · Vision · Image · Voice · Search — terintegrasi di NEXORA NEXUS";
