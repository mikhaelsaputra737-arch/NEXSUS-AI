"use client";

import { Cpu } from "lucide-react";
import { NexoraLogo } from "@/components/chat/nexora-logo";
import { BRAND } from "@/lib/brand";

/**
 * Slim command-center style status bar pinned to the bottom of the app
 * shell, below the chat input. Shows the brand, version, integrated
 * models, and the tagline.
 */
export function StatusBar() {
  return (
    <footer className="flex h-7 shrink-0 items-center gap-3 border-t border-border bg-background/80 px-3 text-[10px] text-muted-foreground backdrop-blur-md md:px-4">
      <span className="flex items-center gap-1.5 font-semibold text-foreground">
        <NexoraLogo className="size-3.5" />
        <span className="hidden sm:inline">{BRAND.name}</span>
        <span className="nexora-aurora-text font-bold">{BRAND.codename}</span>
        <span className="font-mono text-muted-foreground">v{BRAND.version}</span>
      </span>

      <span className="hidden items-center gap-1.5 lg:flex">
        <span className="nexora-live size-1.5 rounded-full bg-emerald-500" />
        <Cpu className="size-3" />
        <span className="text-muted-foreground">
          {BRAND.models.map((m) => m.label).join(" · ")}
        </span>
      </span>

      <span className="ml-auto truncate font-medium italic text-muted-foreground">
        {BRAND.tagline}
      </span>
    </footer>
  );
}
