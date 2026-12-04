"use client";

import * as React from "react";
import { NexoraLogo } from "@/components/chat/nexora-logo";
import { BRAND } from "@/lib/brand";

/** Clean empty-chat welcome to avoid render-time store loops. */
export function ChatWelcome() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center px-4 py-10 text-center">
      <h2 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
        Hai, Saputra. Siap mulai?
      </h2>
      <span className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <NexoraLogo className="size-4" />
        {BRAND.name} {BRAND.codename}
      </span>
    </section>
  );
}
