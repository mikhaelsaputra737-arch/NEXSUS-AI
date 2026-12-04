"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "user" | "assistant";

export type Attachment = {
  id: string;
  /** data URL of an image the user attached for vision analysis */
  dataUrl: string;
  name: string;
};

export type SearchResult = {
  title: string;
  url: string;
  snippet: string;
  host: string;
};

export type Message = {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  /** images attached to a user message (for vision) */
  attachments?: Attachment[];
  /** generated image shown in an assistant message */
  image?: { dataUrl: string; prompt: string };
  /** web search results associated with an assistant message */
  search?: SearchResult[];
  /** whether this message was answered using web search */
  searched?: boolean;
};

export type Conversation = {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
};

type ChatState = {
  conversations: Conversation[];
  activeId: string | null;
  isStreaming: boolean;
  abortController: AbortController | null;

  // AI feature flags / state
  searchMode: boolean;
  pendingAttachments: Attachment[];
  isSearching: boolean;
  isRecording: boolean;
  generatingImage: boolean;

  activeConversation: () => Conversation | null;

  newConversation: () => string;
  selectConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  renameConversation: (id: string, title: string) => void;
  clearAll: () => void;

  setSearchMode: (on: boolean) => void;
  addAttachment: (file: File) => void;
  removeAttachment: (id: string) => void;
  clearAttachments: () => void;
  setRecording: (on: boolean) => void;

  sendMessage: (text: string) => Promise<void>;
  sendVision: (prompt: string, images: string[], names: string[]) => Promise<void>;
  generateImage: (prompt: string, size: string) => Promise<{ dataUrl: string } | null>;
  stopStreaming: () => void;
};

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function deriveTitle(text: string) {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > 42 ? clean.slice(0, 42) + "…" : clean || "Percakapan baru";
}

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      conversations: [],
      activeId: null,
      isStreaming: false,
      abortController: null,

      searchMode: false,
      pendingAttachments: [],
      isSearching: false,
      isRecording: false,
      generatingImage: false,

      activeConversation: () => {
        const { conversations, activeId } = get();
        if (!activeId) return null;
        return conversations.find((c) => c.id === activeId) ?? null;
      },

      newConversation: () => {
        const id = uid();
        const conv: Conversation = {
          id,
          title: "Percakapan baru",
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((s) => ({
          conversations: [conv, ...s.conversations],
          activeId: id,
          pendingAttachments: [],
        }));
        return id;
      },

      selectConversation: (id) =>
        set({ activeId: id, pendingAttachments: [] }),

      deleteConversation: (id) =>
        set((s) => {
          const conversations = s.conversations.filter((c) => c.id !== id);
          const activeId =
            s.activeId === id ? conversations[0]?.id ?? null : s.activeId;
          return { conversations, activeId };
        }),

      renameConversation: (id, title) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === id ? { ...c, title } : c
          ),
        })),

      clearAll: () =>
        set({ conversations: [], activeId: null, pendingAttachments: [] }),

      setSearchMode: (on) => set({ searchMode: on }),
      setRecording: (on) => set({ isRecording: on }),

      addAttachment: (file) => {
        fileToDataUrl(file).then((dataUrl) => {
          set((s) => ({
            pendingAttachments: [
              ...s.pendingAttachments,
              { id: uid(), dataUrl, name: file.name },
            ],
          }));
        });
      },

      removeAttachment: (id) =>
        set((s) => ({
          pendingAttachments: s.pendingAttachments.filter((a) => a.id !== id),
        })),

      clearAttachments: () => set({ pendingAttachments: [] }),

      stopStreaming: () => {
        const ac = get().abortController;
        if (ac) ac.abort();
        set({ isStreaming: false, abortController: null });
      },

      // ------------------------------------------------------------------
      // Standard chat (with optional web search mode)
      // ------------------------------------------------------------------
      sendMessage: async (text) => {
        const content = text.trim();
        if (!content || get().isStreaming) return;

        const attachments = get().pendingAttachments;
        // If there are image attachments, route to vision instead.
        if (attachments.length > 0) {
          await get().sendVision(
            content,
            attachments.map((a) => a.dataUrl),
            attachments.map((a) => a.name)
          );
          return;
        }

        let activeId = get().activeId;
        if (!activeId) activeId = get().newConversation();

        const userMsg: Message = {
          id: uid(),
          role: "user",
          content,
          createdAt: Date.now(),
        };
        const assistantMsg: Message = {
          id: uid(),
          role: "assistant",
          content: "",
          createdAt: Date.now(),
        };

        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === activeId
              ? {
                  ...c,
                  title:
                    c.messages.length === 0 ? deriveTitle(content) : c.title,
                  messages: [...c.messages, userMsg, assistantMsg],
                  updatedAt: Date.now(),
                }
              : c
          ),
        }));

        const conv = get().conversations.find((c) => c.id === activeId);
        const history = conv
          ? conv.messages
              // exclude the empty assistant placeholder we just added
              .filter((m) => !(m.role === "assistant" && m.content === ""))
              .map((m) => ({ role: m.role, content: m.content }))
          : [];

        const searchMode = get().searchMode;
        let searchResults: SearchResult[] = [];

        // Optional web search before generation.
        if (searchMode) {
          set({ isSearching: true });
          try {
            const sres = await fetch("/api/search", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ query: content, num: 5 }),
            });
            if (sres.ok) {
              const sdata = await sres.json();
              if (Array.isArray(sdata.results)) searchResults = sdata.results;
            }
          } catch {
            /* ignore search failure, continue without context */
          } finally {
            set({ isSearching: false });
          }

          // Persist search results on the assistant message for display.
          if (searchResults.length > 0) {
            set((s) => ({
              conversations: s.conversations.map((c) =>
                c.id === activeId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsg.id
                          ? { ...m, search: searchResults, searched: true }
                          : m
                      ),
                    }
                  : c
              ),
            }));
          }
        }

        const ac = new AbortController();
        set({ isStreaming: true, abortController: ac });

        try {
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              messages: history,
              searchResults,
            }),
            signal: ac.signal,
          });

          if (!res.ok) {
            let errMsg = `Permintaan gagal (HTTP ${res.status})`;
            try {
              const data = await res.json();
              if (data?.error) errMsg = data.error;
            } catch {}
            throw new Error(errMsg);
          }
          if (!res.body) throw new Error("Respons streaming tidak tersedia");

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let acc = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            acc += decoder.decode(value, { stream: true });
            set((s) => ({
              conversations: s.conversations.map((c) =>
                c.id === activeId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsg.id
                          ? { ...m, content: acc }
                          : m
                      ),
                    }
                  : c
              ),
            }));
          }

          if (!acc.trim()) {
            set((s) => ({
              conversations: s.conversations.map((c) =>
                c.id === activeId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsg.id
                          ? {
                              ...m,
                              content:
                                "[Tidak ada respons dari model. Silakan coba lagi.]",
                            }
                          : m
                      ),
                    }
                  : c
              ),
            }));
          }
        } catch (err: any) {
          if (err?.name !== "AbortError") {
            const errText =
              err?.message || "Terjadi kesalahan tak terduga.";
            set((s) => ({
              conversations: s.conversations.map((c) =>
                c.id === activeId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsg.id
                          ? {
                              ...m,
                              content:
                                (m.content ? m.content + "\n\n" : "") +
                                `⚠️ ${errText}`,
                            }
                          : m
                      ),
                    }
                  : c
              ),
            }));
          }
        } finally {
          set({ isStreaming: false, abortController: null });
        }
      },

      // ------------------------------------------------------------------
      // Vision: analyze attached images
      // ------------------------------------------------------------------
      sendVision: async (prompt, images, names) => {
        if (get().isStreaming) return;
        const text = prompt.trim() || "Analisis gambar ini secara mendetail.";

        let activeId = get().activeId;
        if (!activeId) activeId = get().newConversation();

        const userMsg: Message = {
          id: uid(),
          role: "user",
          content: text,
          createdAt: Date.now(),
          attachments: images.map((dataUrl, i) => ({
            id: uid(),
            dataUrl,
            name: names[i] || `gambar-${i + 1}`,
          })),
        };
        const assistantMsg: Message = {
          id: uid(),
          role: "assistant",
          content: "",
          createdAt: Date.now(),
        };

        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === activeId
              ? {
                  ...c,
                  title:
                    c.messages.length === 0 ? deriveTitle(text) : c.title,
                  messages: [...c.messages, userMsg, assistantMsg],
                  updatedAt: Date.now(),
                }
              : c
          ),
          pendingAttachments: [],
        }));

        const conv = get().conversations.find((c) => c.id === activeId);
        const history = conv
          ? conv.messages
              .filter((m) => !(m.role === "assistant" && m.content === ""))
              .filter((m) => !m.attachments?.length)
              .map((m) => ({ role: m.role, content: m.content }))
          : [];

        const ac = new AbortController();
        set({ isStreaming: true, abortController: ac });

        try {
          const res = await fetch("/api/vision", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: text, images, history }),
            signal: ac.signal,
          });

          if (!res.ok) {
            let errMsg = `Permintaan gagal (HTTP ${res.status})`;
            try {
              const data = await res.json();
              if (data?.error) errMsg = data.error;
            } catch {}
            throw new Error(errMsg);
          }

          const data = await res.json();
          const reply =
            (data && data.text) ||
            "[Tidak ada respons dari model vision.]";

          set((s) => ({
            conversations: s.conversations.map((c) =>
              c.id === activeId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsg.id
                        ? { ...m, content: reply }
                        : m
                    ),
                  }
                : c
            ),
          }));
        } catch (err: any) {
          if (err?.name !== "AbortError") {
            const errText =
              err?.message || "Analisis gambar gagal.";
            set((s) => ({
              conversations: s.conversations.map((c) =>
                c.id === activeId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsg.id
                          ? { ...m, content: `⚠️ ${errText}` }
                          : m
                      ),
                    }
                  : c
              ),
            }));
          }
        } finally {
          set({ isStreaming: false, abortController: null });
        }
      },

      // ------------------------------------------------------------------
      // Image generation
      // ------------------------------------------------------------------
      generateImage: async (prompt, size) => {
        const clean = prompt.trim();
        if (!clean || get().generatingImage) return null;

        let activeId = get().activeId;
        if (!activeId) activeId = get().newConversation();

        const userMsg: Message = {
          id: uid(),
          role: "user",
          content: `🎨 Buatkan gambar: ${clean}`,
          createdAt: Date.now(),
        };
        const assistantMsg: Message = {
          id: uid(),
          role: "assistant",
          content: "",
          createdAt: Date.now(),
        };

        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === activeId
              ? {
                  ...c,
                  title:
                    c.messages.length === 0
                      ? deriveTitle(`Gambar: ${clean}`)
                      : c.title,
                  messages: [...c.messages, userMsg, assistantMsg],
                  updatedAt: Date.now(),
                }
              : c
          ),
          generatingImage: true,
        }));

        try {
          const res = await fetch("/api/image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: clean, size }),
          });
          if (!res.ok) {
            let errMsg = `Generasi gambar gagal (HTTP ${res.status})`;
            try {
              const data = await res.json();
              if (data?.error) errMsg = data.error;
            } catch {}
            throw new Error(errMsg);
          }
          const data = await res.json();
          const dataUrl = data?.dataUrl;
          if (!dataUrl) throw new Error("Gambar tidak diterima.");

          set((s) => ({
            conversations: s.conversations.map((c) =>
              c.id === activeId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsg.id
                        ? {
                            ...m,
                            image: { dataUrl, prompt: clean },
                            content: `Berikut gambar yang dibuat untuk prompt: **${clean}**`,
                          }
                        : m
                    ),
                  }
                : c
            ),
          }));
          return { dataUrl };
        } catch (err: any) {
          const errText = err?.message || "Generasi gambar gagal.";
          set((s) => ({
            conversations: s.conversations.map((c) =>
              c.id === activeId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMsg.id
                        ? { ...m, content: `⚠️ ${errText}` }
                        : m
                    ),
                  }
                : c
            ),
          }));
          return null;
        } finally {
          set({ generatingImage: false });
        }
      },
    }),
    {
      name: "nexora-nexus-conversations",
      // Guard against blocked/throwing storage (e.g. cross-origin iframes).
      storage: {
        getItem: (name) => {
          try {
            const raw = localStorage.getItem(name);
            return raw ? JSON.parse(raw) : null;
          } catch {
            return null;
          }
        },
        setItem: (name, value) => {
          try {
            localStorage.setItem(name, JSON.stringify(value));
          } catch {
            /* storage blocked — ignore */
          }
        },
        removeItem: (name) => {
          try {
            localStorage.removeItem(name);
          } catch {
            /* ignore */
          }
        },
      },
      partialize: (s) => ({
        conversations: s.conversations,
        activeId: s.activeId,
        searchMode: s.searchMode,
      }),
    }
  )
);
