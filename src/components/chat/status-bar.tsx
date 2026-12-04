"use client";

import { Cpu } from "lucide-react";
import { NexoraLogo } from "@/components/chat/nexora-logo";
import { BRAND } from "@/lib/brand";

/** Slim status bar with product details and developer credit. */
export function StatusBar() {
  return (
    <footer className="flex min-h-7 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-background/80 px-3 py-1 text-[10px] text-muted-foreground backdrop-blur-md md:px-4">
      <span className="flex items-center gap-1.5 font-semibold text-foreground">
        <NexoraLogo className="size-3.5" />
        <span className="hidden sm:inline">{BRAND.name}</span>
        <span className="nexora-aurora-text font-bold">{BRAND.codename}</span>
        <span className="font-mono text-muted-foreground">v{BRAND.version}</span>
      </span>
      <span className="hidden items-center gap-1.5 lg:flex">
        <span className="nexora-live size-1.5 rounded-full bg-emerald-500" />
        <Cpu className="size-3" />
        <span className="text-muted-foreground">{BRAND.models.map((m) => m.label).join(" · ")}</span>
      </span>
      <span className="ml-auto truncate font-medium italic text-muted-foreground">{BRAND.tagline}</span>
      <a className="shrink-0 text-muted-foreground transition-colors hover:text-foreground" href="https://github.com/mikhaelsaputra737-arch" target="_blank" rel="noreferrer">
        Dikembangkan oleh Mikhael Saputra
      </a>
    </footer>
  );
}
