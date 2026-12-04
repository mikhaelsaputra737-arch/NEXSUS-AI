"use client";

import * as React from "react";
import { NexoraLogo } from "@/components/chat/nexora-logo";
import { BRAND } from "@/lib/brand";

type Props = { children: React.ReactNode };
type State = { hasError: boolean; message?: string };

export class AppErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message };
  }

  componentDidCatch(error: Error) {
    console.error("AppErrorBoundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-[100dvh] w-full flex-col items-center justify-center gap-4 bg-background px-6 text-center">
          <NexoraLogo className="size-12" />
          <div className="space-y-1">
            <h1 className="text-lg font-bold">{BRAND.fullName}</h1>
            <p className="text-sm text-muted-foreground">
              Terjadi kesalahan saat memuat aplikasi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.clear();
              } catch {}
              window.location.reload();
            }}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Muat ulang & bersihkan data
          </button>
          {this.state.message && (
            <p className="max-w-md text-[11px] text-muted-foreground/70">
              {this.state.message}
            </p>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}
