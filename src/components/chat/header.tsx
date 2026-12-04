"use client";

import * as React from "react";
import { PanelLeft, Plus, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/chat/theme-toggle";
import { NexoraLogo } from "@/components/chat/nexora-logo";
import { useChatStore } from "@/store/chat-store";
import { BRAND } from "@/lib/brand";

export function ChatHeader({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const newConversation = useChatStore((s) => s.newConversation);
  const isStreaming = useChatStore((s) => s.isStreaming);

  return (
    <header className="nexora-topline sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-background/80 px-3 backdrop-blur-md md:px-4">
      <Button variant="ghost" size="icon" className="md:hidden" onClick={onToggleSidebar} aria-label="Buka menu">
        <PanelLeft className="size-5" />
      </Button>

      <div className="flex min-w-0 items-center gap-2.5">
        <div className="relative flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/60 nexora-glass">
          <NexoraLogo className="size-6" />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-bold tracking-tight">
              {BRAND.name}{" "}<span className="nexora-aurora-text">{BRAND.codename}</span>
            </h1>
            <Badge variant="outline" className="hidden shrink-0 gap-1 border-emerald-500/40 bg-emerald-500/10 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 sm:inline-flex">
              <Layers className="size-2.5" />v{BRAND.version}
            </Badge>
          </div>
          <p className="hidden truncate text-[11px] text-muted-foreground sm:block">
            {BRAND.subtitle} · {BRAND.models.length} model AI terpadu
          </p>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => newConversation()} disabled={isStreaming}>
                <Plus className="size-4" /><span className="hidden sm:inline">Percakapan baru</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Mulai percakapan baru</TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <ThemeToggle />
      </div>
    </header>
  );
}
