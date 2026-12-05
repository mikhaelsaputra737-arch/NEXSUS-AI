import type { NexusAgent, NexusRoute } from "./types";

const ROUTES: Array<{ module: NexusRoute["module"]; agent: NexusAgent; patterns: RegExp[]; reason: string }> = [
  { module: "image", agent: "creative", patterns: [/\b(generat|buat|bikin|edit|ubah|hapus background|text.to.image|gambar)\b/i], reason: "Permintaan pembuatan atau pengeditan gambar." },
  { module: "vision", agent: "analyst", patterns: [/\b(analisis|jelaskan|identifikasi|baca|ocr|apa yang ada|gambar|foto|screenshot|visual)\b/i], reason: "Permintaan analisis visual; unggah gambar melalui workspace vision." },
  { module: "research", agent: "researcher", patterns: [/\b(riset|research|jurnal|literatur|referensi|sumber|citation|kutipan|fakta|terbaru|berita|saat ini|web search)\b/i], reason: "Permintaan riset atau verifikasi informasi." },
  { module: "code", agent: "coder", patterns: [/\b(kode|coding|program|debug|bug|refactor|typescript|javascript|python|sql|api|database|test|stack trace)\b/i], reason: "Permintaan rekayasa perangkat lunak." },
  { module: "audio", agent: "general", patterns: [/\b(audio|suara|speech|transkrip|transkripsi|ucapkan|bicara)\b/i], reason: "Permintaan terkait audio atau suara." },
  { module: "data", agent: "analyst", patterns: [/\b(data|statistik|spreadsheet|csv|excel|analisis angka|visualisasi|prediksi)\b/i], reason: "Permintaan analisis data." },
  { module: "writing", agent: "writer", patterns: [/\b(tulis|menulis|draft|artikel|esai|email|parafrase|terjemahkan|ringkas|summarize)\b/i], reason: "Permintaan penulisan, penerjemahan, atau peringkasan." },
];

const AGENT_GUIDANCE: Record<NexusAgent, string> = {
  general: "Bantu pengguna secara jelas, akurat, dan proporsional terhadap permintaan.",
  researcher: "Bedakan fakta, interpretasi, dan ketidakpastian. Jangan mengarang sumber, kutipan, atau hasil pencarian. Nyatakan bila bukti yang diberikan tidak cukup.",
  coder: "Berikan solusi teknis yang dapat ditindaklanjuti. Perhatikan validasi input, privasi, keamanan, dan batasan lingkungan; jangan mengklaim kode telah dijalankan bila belum.",
  analyst: "Nyatakan asumsi, metode, dan keterbatasan. Jangan menyimpulkan lebih dari bukti atau data yang tersedia.",
  writer: "Ikuti tujuan, bahasa, nada, dan format pengguna; pertahankan makna dan tandai informasi yang perlu diverifikasi.",
  educator: "Jelaskan langkah demi langkah sesuai tingkat pengguna dan bedakan pendekatan yang pasti dari perkiraan.",
  creative: "Bantu mengembangkan gagasan kreatif. Jika kemampuan generasi media tidak tersedia, jelaskan keterbatasan dengan jujur.",
};

export function routeTask(prompt: string): NexusRoute {
  const match = ROUTES.find((route) => route.patterns.some((pattern) => pattern.test(prompt)));
  if (!match) return { module: "llm", agent: "general", reason: "Permintaan percakapan atau penalaran umum." };
  return { module: match.module, agent: match.agent, reason: match.reason };
}

export function getAgentGuidance(agent: NexusAgent): string {
  return AGENT_GUIDANCE[agent];
}

export const NEXUS_MODULES = [
  { id: "llm", label: "NEXORA LLM", configuredByDefault: true },
  { id: "research", label: "NEXORA RESEARCH", configuredByDefault: true },
  { id: "code", label: "NEXORA CODE", configuredByDefault: true },
  { id: "vision", label: "NEXORA VISION", configuredByDefault: false },
  { id: "image", label: "NEXORA IMAGE", configuredByDefault: false },
  { id: "audio", label: "NEXORA AUDIO", configuredByDefault: false },
  { id: "data", label: "NEXORA DATA", configuredByDefault: false },
  { id: "writing", label: "NEXORA WRITING", configuredByDefault: true },
] as const;
