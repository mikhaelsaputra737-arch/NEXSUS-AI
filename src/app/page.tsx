"use client";

import { NexoraLogo } from "@/components/chat/nexora-logo";
import { BRAND } from "@/lib/brand";
import { ChatApp } from "@/components/chat/chat-app";
import { AppErrorBoundary } from "@/components/chat/app-error-boundary";
import { useMounted } from "@/hooks/use-mounted";

function LoadingScreen() {
  return (
    <div className="nexora-aurora-bg flex h-[100dvh] w-full flex-col items-center justify-center gap-5 bg-background px-6 text-center">
      <NexoraLogo className="nexora-glow size-16" glow />
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight">
          {BRAND.name}{" "}
          <span className="nexora-aurora-text">{BRAND.codename}</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          v{BRAND.version} · {BRAND.releaseType}
        </p>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="nexora-live size-2 rounded-full bg-emerald-500" />
        {BRAND.tagline}
      </div>
    </div>
  );
}

export default function Home() {
  const mounted = useMounted();
  if (!mounted) return <LoadingScreen />;
  return (
    <AppErrorBoundary>
      <ChatApp />
    </AppErrorBoundary>
  );
}
