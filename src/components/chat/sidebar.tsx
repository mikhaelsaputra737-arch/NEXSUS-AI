"use client";

import * as React from "react";
import { PanelLeft, Plus, Layers, Pencil, Check, X, Trash2, MessageSquare, ShieldCheck, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { useChatStore } from "@/store/chat-store";
import { CAPABILITIES } from "@/lib/ai-persona";
import { NexoraLogo } from "@/components/chat/nexora-logo";
import { BRAND } from "@/lib/brand";

const ICONS: Record<string, LucideIcon> = {
  BookOpen: require("lucide-react").BookOpen,
  Code2: require("lucide-react").Code2,
  Brain: require("lucide-react").Brain,
  PenLine: require("lucide-react").PenLine,
  Sparkles: require("lucide-react").Sparkles,
};

function formatRelative(ts: number) {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Baru saja";
  if (min < 60) return `${min} mnt lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} hari lalu`;
  return new Date(ts).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function ChatSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const conversations = useChatStore((s) => s.conversations);
  const activeId = useChatStore((s) => s.activeId);
  const selectConversation = useChatStore((s) => s.selectConversation);
  const newConversation = useChatStore((s) => s.newConversation);
  const deleteConversation = useChatStore((s) => s.deleteConversation);
  const renameConversation = useChatStore((s) => s.renameConversation);
  const clearAll = useChatStore((s) => s.clearAll);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState("");

  const handleNew = () => {
    newConversation();
    onClose();
  };

  const handleSelect = (id: string) => {
    selectConversation(id);
    onClose();
  };

  const startEdit = (id: string, title: string) => {
    setEditingId(id);
    setEditTitle(title);
  };

  const saveEdit = (id: string) => {
    const title = editTitle.trim();
    if (title) renameConversation(id, title);
    setEditingId(null);
  };

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-30 bg-black/50 backdrop-blur-sm transition-opacity md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-300 md:static md:z-0 md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="nexora-topline flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
          <div className="flex size-8 items-center justify-center rounded-lg border border-border/60 bg-card/60">
            <NexoraLogo className="size-6" />
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-bold tracking-tight">
              {BRAND.name}
              <span className="ml-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {BRAND.codename}
              </span>
            </p>
            <p className="truncate text-[10px] text-muted-foreground">
              v{BRAND.version} · {BRAND.subtitle}
            </p>
          </div>
          <Button variant="ghost" size="icon" className="size-8 md:hidden" onClick={onClose} aria-label="Tutup menu">
            <X className="size-4" />
          </Button>
        </div>

        <div className="p-3">
          <Button className="w-full justify-start gap-2" onClick={handleNew}>
            <Plus className="size-4" />
            Percakapan baru
          </Button>
        </div>

        <div className="px-3 pb-1">
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Riwayat</p>
        </div>
        <ScrollArea className="flex-1 px-3">
          {conversations.length === 0 ? (
            <div className="px-2 py-6 text-center">
              <MessageSquare className="mx-auto mb-2 size-7 text-muted-foreground/50" />
              <p className="text-xs text-muted-foreground">
                Belum ada percakapan.<br />Mulai bertanya untuk membuat riwayat.
              </p>
            </div>
          ) : (
            <ul className="space-y-1 pb-3">
              {conversations.map((c) => (
                <li key={c.id}>
                  <div
                    className={cn(
                      "group flex cursor-pointer items-start gap-2 rounded-lg border border-transparent px-2.5 py-2 transition-colors",
                      c.id === activeId ? "bg-sidebar-accent text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/60"
                    )}
                    onClick={() => editingId !== c.id && handleSelect(c.id)}
                  >
                    <MessageSquare className={cn("mt-0.5 size-3.5 shrink-0", c.id === activeId ? "text-emerald-500" : "text-muted-foreground")} />
                    <div className="min-w-0 flex-1">
                      {editingId === c.id ? (
                        <input
                          autoFocus
                          value={editTitle}
                          maxLength={80}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEdit(c.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="h-6 w-full rounded border border-border bg-background px-1.5 text-xs outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      ) : (
                        <p className="truncate text-xs font-medium">{c.title}</p>
                      )}
                      <p className="truncate text-[10px] text-muted-foreground">
                        {c.messages.length} pesan · {formatRelative(c.updatedAt)}
                      </p>
                    </div>
                    {editingId === c.id ? (
                      <div className="flex shrink-0 gap-0.5">
                        <button type="button" className="rounded p-1 text-emerald-600 hover:bg-emerald-500/10" onClick={(e) => { e.stopPropagation(); saveEdit(c.id); }} aria-label="Simpan judul">
                          <Check className="size-3.5" />
                        </button>
                        <button type="button" className="rounded p-1 text-muted-foreground hover:bg-muted" onClick={(e) => { e.stopPropagation(); setEditingId(null); }} aria-label="Batal edit">
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex shrink-0 opacity-0 transition-opacity group-hover:opacity-100">
                        <button type="button" className="rounded p-1 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-600" onClick={(e) => { e.stopPropagation(); startEdit(c.id, c.title); }} aria-label="Edit judul percakapan">
                          <Pencil className="size-3.5" />
                        </button>
                        <button type="button" className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={(e) => { e.stopPropagation(); deleteConversation(c.id); }} aria-label="Hapus percakapan">
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>

        <div className="border-t border-sidebar-border p-3">
          <p className="px-1 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Kapabilitas</p>
          <div className="mb-3 grid grid-cols-1 gap-1">
            {CAPABILITIES.map((cap) => {
              const Icon = ICONS[cap.icon] ?? require("lucide-react").Sparkles;
              return (
                <button key={cap.id} type="button" onClick={() => { newConversation(); sendMessage(cap.prompts[0]); onClose(); }} className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent/60">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"><Icon className="size-3.5" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium">{cap.title}</span></span>
                </button>
              );
            })}
          </div>

          {conversations.length > 0 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-xs text-muted-foreground hover:text-destructive">
                  <Trash2 className="size-3.5" />Hapus semua riwayat
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader><AlertDialogTitle>Hapus semua riwayat?</AlertDialogTitle><AlertDialogDescription>Semua percakapan akan dihapus permanen dan tidak dapat dikembalikan.</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>Batal</AlertDialogCancel><AlertDialogAction onClick={clearAll} className="bg-destructive text-white hover:bg-destructive/90">Hapus semua</AlertDialogAction></AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400"><ShieldCheck className="size-3.5 shrink-0" />{BRAND.tagline}</div>
            <p className="mt-1 text-[10px] leading-tight text-muted-foreground">{BRAND.principle}</p>
          </div>
        </div>
      </aside>
    </>
  );
}
