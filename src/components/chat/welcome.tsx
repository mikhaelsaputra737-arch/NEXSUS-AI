"use client";

import * as React from "react";
import { useChatStore } from "@/store/chat-store";

/** Minimal empty-chat welcome inspired by the supplied ChatGPT reference. */
export function ChatWelcome() {
  const messages = useChatStore((s) => s.activeConversation()?.messages ?? []);
  const firstUserMessage = messages.find((message) => message.role === "user")?.content;
  const firstName = firstUserMessage ? "Saputra" : "Saputra";

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center px-4 py-10 text-center">
      <h2 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
        Halo, {firstName}. Siap mulai?
      </h2>
    </section>
  );
}
