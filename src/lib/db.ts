import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient };

function databaseUrl() {
  const value = process.env.DATABASE_URL;
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") return null;
    // Prisma's PostgreSQL connector supports these URL pool controls. Respect explicit operator settings.
    if (!parsed.searchParams.has("connection_limit")) parsed.searchParams.set("connection_limit", process.env.DB_CONNECTION_LIMIT || "10");
    if (!parsed.searchParams.has("pool_timeout")) parsed.searchParams.set("pool_timeout", process.env.DB_POOL_TIMEOUT_SECONDS || "10");
    return parsed.toString();
  } catch { return null; }
}

const url = databaseUrl();
if (!url && process.env.NODE_ENV === "production") {
  // Do not connect on import; the database health endpoint reports the disabled configuration explicitly.
}

export const db = globalForPrisma.prisma ?? new PrismaClient({
  ...(url ? { datasources: { db: { url } } } : {}),
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

export function databaseConfigured() { return Boolean(url); }

export async function disconnectDatabase() { await db.$disconnect(); }
