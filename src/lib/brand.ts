/**
 * NEXORA NEXUS — v3.0.0 (MAJOR RELEASE)
 * "Integrasi berbagai model AI"
 * Central brand identity for the NEXORA personal AI ecosystem.
 */
export const BRAND = {
  name: "NEXORA",
  codename: "NEXUS",
  version: "3.0.0",
  releaseType: "MAJOR RELEASE",
  tagline: "Integrasi berbagai model AI.",
  fullName: "NEXORA NEXUS",
  subtitle: "Multi-Model AI Ecosystem",
  vision:
    "Satu ekosistem, banyak model — chat cerdas, generasi gambar, penglihatan, suara, dan pencarian web terpadu dalam antarmuka elegan.",
  /** The six integrated AI models of the NEXUS release. */
  models: [
    { id: "chat", label: "Chat LLM", desc: "Penalaran & penulisan", icon: "MessageSquare" },
    { id: "vision", label: "Vision", desc: "Pemahaman gambar", icon: "Eye" },
    { id: "image", label: "Image Gen", desc: "Generasi gambar", icon: "Image" },
    { id: "tts", label: "Voice Out", desc: "Text → suara", icon: "Volume2" },
    { id: "asr", label: "Voice In", desc: "Suara → text", icon: "Mic" },
    { id: "search", label: "Web Search", desc: "Info real-time", icon: "Globe" },
  ],
  /** Final principle line shown in the sidebar footer. */
  principle: "Think critically. Verify facts. Build solutions. Deliver quality.",
} as const;
