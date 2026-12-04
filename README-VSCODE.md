# NEXORA NEXUS v3.0.0 — Source Code

Personal AI Ecosystem yang mengintegrasikan 6 model AI (Chat, Vision, Image, TTS, ASR, Search) dalam satu antarmuka elegan.

## Cara Mengedit di VS Code

### 1. Ekstrak arsip
Ekstrak file `nexora-nexus-v3.0.0-source.zip` ke folder tujuan, misalnya:

```
~/projects/nexora-nexus
```

### 2. Buka di VS Code
- Buka **VS Code**
- `File` → `Open Folder...` → pilih folder hasil ekstrak
- Atau dari terminal:
  ```bash
  cd nexora-nexus
  code .
  ```

### 3. Install dependencies
Proyek ini menggunakan [Bun](https://bun.sh) sebagai runtime/package manager (Node.js 18+ juga didukung).

```bash
bun install
# atau
npm install
```

### 4. Jalankan dev server
```bash
bun run dev
# atau
npm run dev
```
Server berjalan di `http://localhost:3000`.

### 5. Rekomendasi ekstensi VS Code
Buka panel Extensions (`Ctrl+Shift+X` / `Cmd+Shift+X`) lalu install:
- **ESLint** (dbaeumer.vscode-eslint)
- **Prettier - Code formatter** (esbenp.prettier-vscode)
- **Tailwind CSS IntelliSense** (bradlc.vscode-tailwindcss)
- **TypeScript Vue Plugin** — opsional
- **Prisma** (Prisma.prisma) — untuk `prisma/schema.prisma`
- **PostCSS Language Support** (csstools.postcss)

### 6. Konfigurasi environment
Buat file `.env` di root proyek:
```
# Z.AI SDK otomatis terkonfigurasi di sandbox.
# Untuk pengembangan lokal, set API key sesuai dokumentasi z-ai-web-dev-sdk.
```

Database SQLite sudah disertakan via Prisma. Untuk reset:
```bash
bun run db:push
```

## Struktur Proyek

```
nexora-nexus/
├── src/
│   ├── app/                  # Next.js App Router
│   │   ├── page.tsx          # Halaman utama (chat)
│   │   ├── layout.tsx        # Root layout + metadata
│   │   ├── globals.css       # Styling global + tema
│   │   └── api/              # API routes (chat, vision, image, tts, asr, search)
│   ├── components/
│   │   ├── chat/             # Komponen UI aplikasi chat
│   │   ├── ui/               # shadcn/ui component library
│   │   └── theme-provider.tsx
│   ├── hooks/                # Custom React hooks
│   ├── lib/                  # Utilitas (brand, ai-persona, db, utils)
│   └── store/                # Zustand state management
├── prisma/
│   └── schema.prisma         # Database schema
├── public/                   # Aset statis
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
├── postcss.config.mjs
├── eslint.config.mjs
└── components.json           # konfigurasi shadcn/ui
```

## Fitur Utama
- **6 Model AI Terpadu**: Chat (streaming), Vision (gambar), Image Generation, TTS (text-to-speech), ASR (speech-to-text), Web Search
- **Brand System**: Aurora gradient, glassmorphism, logo SVG kustom
- **Dark/Light Mode** dengan next-themes
- **State Persisten** via Zustand + localStorage
- **Responsif** mobile-first

## Lint & Build
```bash
bun run lint      # cek kualitas kode
bun run build     # build produksi (jangan gunakan di sandbox)
```

---
© NEXORA NEXUS v3.0.0 — Integrasi berbagai model AI.
