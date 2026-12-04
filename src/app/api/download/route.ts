import { NextRequest, NextResponse } from "next/server";
import { execFileSync } from "child_process";
import { readFileSync, mkdtempSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { BRAND } from "@/lib/brand";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/download
 *
 * Mengemas seluruh source code proyek menjadi file .zip yang dapat
 * diunduh dan dibuka/diedit di VS Code. Direktori yang tidak relevan
 * untuk editing (node_modules, .next, .git, database, log, dll.)
 * dikecualikan agar arsip tetap ringan.
 */
export async function GET(_req: NextRequest) {
  const projectRoot = process.cwd();
  const tmpDir = mkdtempSync(join(tmpdir(), "nexora-src-"));
  const zipName = `nexora-nexus-v${BRAND.version}-source.zip`;
  const zipPath = join(tmpDir, zipName);

  try {
    // Pola pengecualian — biar arsip hanya berisi source yang bisa diedit.
    const excludes = [
      "node_modules/*",
      "node_modules",
      ".next/*",
      ".next",
      ".git/*",
      ".git",
      "db/*",
      "db",
      "upload/*",
      "upload",
      "tests/*",
      "tests",
      "examples/*",
      "examples",
      "skills/*",
      "skills",
      "download/*",
      "download",
      "mini-services/*",
      "mini-services",
      "agent-ctx/*",
      "agent-ctx",
      ".zscripts/*",
      ".zscripts",
      ".vscode/*",
      ".vscode",
      "dev.log",
      "server.log",
      "*.log",
      "nexora-*-source.zip",
      ".DS_Store",
      "Thumbs.db",
    ];

    // `-x` harus diikuti daftar pola. `-r` rekursif, `-q` quiet.
    const args = ["-r", "-q", zipPath, ".", "-x", ...excludes];

    execFileSync("zip", args, {
      cwd: projectRoot,
      stdio: ["ignore", "ignore", "ignore"],
      maxBuffer: 512 * 1024 * 1024,
    });

    const buf = readFileSync(zipPath);

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${zipName}"`,
        "Content-Length": String(buf.length),
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[/api/download] gagal membuat zip:", err);
    return NextResponse.json(
      { error: "Gagal membuat arsip source code." },
      { status: 500 }
    );
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
}
