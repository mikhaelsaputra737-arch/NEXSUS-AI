"use client";

import * as React from "react";
import {
  BookOpen,
  Brain,
  Code2,
  PenLine,
  Sparkles,
  Send,
  Layers,
  Eye,
  Image as ImageIcon,
  Volume2,
  Mic,
  Globe,
  MessageSquare,
  Download,
  FileCode2,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CAPABILITIES } from "@/lib/ai-persona";
import { useChatStore } from "@/store/chat-store";
import { NexoraLogo } from "@/components/chat/nexora-logo";
import { BRAND } from "@/lib/brand";

const ICONS: Record<string, LucideIcon> = {
  BookOpen,
  Code2,
  Brain,
  PenLine,
  Sparkles,
};

const MODEL_ICONS: Record<string, LucideIcon> = {
  MessageSquare,
  Eye,
  Image: ImageIcon,
  Volume2,
  Mic,
  Globe,
};

const PRINCIPLES = [
  { label: "Accuracy", desc: "Akurat & terverifikasi" },
  { label: "Depth", desc: "Analisis mendalam" },
  { label: "Clarity", desc: "Jelas dipahami" },
  { label: "Logic", desc: "Konsisten logis" },
  { label: "Reliability", desc: "Tanpa mengarang" },
  { label: "Practicality", desc: "Solusi terapan" },
];

const DOWNLOAD_STEPS = [
  "Klik tombol unduh di bawah",
  "Ekstrak file .zip",
  "Buka folder di VS Code",
  "Jalankan `bun install` lalu `bun run dev`",
];

function DownloadSourceCard() {
  const [downloading, setDownloading] = React.useState(false);
  const [done, setDone] = React.useState(false);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    setDone(false);
    try {
      const res = await fetch("/api/download");
      if (!res.ok) throw new Error("Gagal mengunduh");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nexora-nexus-v${BRAND.version}-source.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDone(true);
      setTimeout(() => setDone(false), 4000);
    } catch {
      // abaikan
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="nexora-glass overflow-hidden rounded-2xl border border-border shadow-sm">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <FileCode2 className="size-6" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold sm:text-base">
              Unduh & Edit di VS Code
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-[13px]">
              Dapatkan seluruh source code sebagai .zip, ekstrak, lalu buka di
              Visual Studio Code untuk diedit.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className={cn(
            "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all disabled:opacity-60",
            done
              ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
              : "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
          )}
        >
          {downloading ? (
            <>
              <Download className="size-4 animate-bounce" />
              Mengemas...
            </>
          ) : done ? (
            <>
              <CheckCircle2 className="size-4" />
              Terunduh!
            </>
          ) : (
            <>
              <Download className="size-4" />
              Unduh Source (.zip)
            </>
          )}
        </button>
      </div>
      <div className="border-t border-border/60 bg-muted/30 px-4 py-3 sm:px-5">
        <ol className="grid gap-1.5 sm:grid-cols-2">
          {DOWNLOAD_STEPS.map((step, i) => (
            <li
              key={i}
              className="flex items-center gap-2 text-[11px] text-muted-foreground sm:text-xs"
            >
              <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function ChatWelcome() {
  const sendMessage = useChatStore((s) => s.sendMessage);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const [active, setActive] = React.useState(CAPABILITIES[0].id);
  const activeCap = CAPABILITIES.find((c) => c.id === active) ?? CAPABILITIES[0];
  const ActiveIcon = ICONS[activeCap.icon] ?? Sparkles;

  return (
    <div className="nexora-aurora-bg mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8">
      {/* Hero */}
      <div className="mb-7 text-center">
        <div className="mx-auto mb-5 flex size-20 items-center justify-center rounded-2xl border border-border/50 nexora-glass">
          <NexoraLogo className="nexora-glow size-12" glow />
        </div>

        <div className="mb-2 flex items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            <Layers className="size-3" />
            {BRAND.releaseType}
          </span>
          <span className="inline-flex items-center rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
            v{BRAND.version}
          </span>
        </div>

        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {BRAND.name}{" "}
          <span className="nexora-aurora-text">{BRAND.codename}</span>
        </h2>

        <p className="mt-2 text-sm font-medium italic text-muted-foreground sm:text-base">
          “{BRAND.tagline}”
        </p>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          {BRAND.vision}
        </p>
      </div>

      {/* Integrated AI models */}
      <div className="mb-7">
        <p className="mb-2 text-center text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {BRAND.models.length} Model AI Terpadu
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {BRAND.models.map((m) => {
            const Icon = MODEL_ICONS[m.icon] ?? Sparkles;
            return (
              <div
                key={m.id}
                className="nexora-pillar flex flex-col items-center rounded-xl border border-border nexora-glass px-2 py-2.5 text-center hover:border-emerald-500/40"
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Icon className="size-4" />
                </span>
                <p className="mt-1.5 text-[11px] font-semibold">{m.label}</p>
                <p className="mt-0.5 text-[9px] leading-tight text-muted-foreground">
                  {m.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Principles strip */}
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {PRINCIPLES.map((p) => (
          <div
            key={p.label}
            className="rounded-lg border border-border bg-card/40 px-2.5 py-2 text-center"
          >
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {p.label}
            </p>
            <p className="mt-0.5 text-[10px] leading-tight text-muted-foreground">
              {p.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Capability tabs + prompts */}
      <div className="nexora-glass rounded-2xl border border-border p-3 shadow-sm sm:p-4">
        <div className="mb-4 flex flex-wrap gap-1.5">
          {CAPABILITIES.map((cap) => {
            const Icon = ICONS[cap.icon] ?? Sparkles;
            const isActive = cap.id === active;
            return (
              <button
                key={cap.id}
                type="button"
                onClick={() => setActive(cap.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  isActive
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <Icon className="size-3.5" />
                {cap.title}
              </button>
            );
          })}
        </div>

        <div className="mb-3 flex items-start gap-3 rounded-xl bg-muted/40 p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <ActiveIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold">{activeCap.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {activeCap.description}
            </p>
          </div>
        </div>

        <div className="grid gap-2">
          {activeCap.prompts.map((prompt, i) => (
            <button
              key={i}
              type="button"
              disabled={isStreaming}
              onClick={() => sendMessage(prompt)}
              className="group flex items-center gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-left text-sm transition-all hover:border-emerald-500/40 hover:bg-emerald-500/5 disabled:opacity-50"
            >
              <span className="flex-1 leading-snug">{prompt}</span>
              <Send className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-emerald-500" />
            </button>
          ))}
        </div>
      </div>

      {/* Download source code untuk diedit di VS Code */}
      <DownloadSourceCard />
    </div>
  );
}
