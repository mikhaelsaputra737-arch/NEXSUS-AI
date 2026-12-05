import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

export class AuthError extends Error {
  constructor(message = "Authentication required", public status = 401) { super(message); }
}

type Claims = { sub?: string; email?: string; name?: string; exp?: number; iss?: string; aud?: string | string[] };
function decode(value: string) { return Buffer.from(value, "base64url").toString("utf8"); }

/** Verify a trusted HS256 JWT issued by the configured authentication service. Never trust raw user IDs. */
function verifyToken(token: string): Claims {
  const secret = process.env.NEXUS_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new AuthError("Authentication is not configured", 503);
  const parts = token.split(".");
  if (parts.length !== 3) throw new AuthError();
  let header: any; let claims: Claims;
  try { header = JSON.parse(decode(parts[0])); claims = JSON.parse(decode(parts[1])); } catch { throw new AuthError(); }
  if (header?.alg !== "HS256" || typeof claims.sub !== "string" || !claims.sub || typeof claims.email !== "string" || !claims.email || typeof claims.exp !== "number" || claims.exp <= Math.floor(Date.now() / 1000)) throw new AuthError();
  if (process.env.NEXUS_AUTH_ISSUER && claims.iss !== process.env.NEXUS_AUTH_ISSUER) throw new AuthError();
  if (process.env.NEXUS_AUTH_AUDIENCE && !(Array.isArray(claims.aud) ? claims.aud.includes(process.env.NEXUS_AUTH_AUDIENCE) : claims.aud === process.env.NEXUS_AUTH_AUDIENCE)) throw new AuthError();
  const secret = process.env.NEXUS_SESSION_SECRET!;
  const expected = createHmac("sha256", secret).update(`${parts[0]}.${parts[1]}`).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(parts[2], "base64url"); } catch { throw new AuthError(); }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) throw new AuthError();
  return claims;
}

export async function requireUser(req: NextRequest) {
  const authorization = req.headers.get("authorization");
  const cookie = req.cookies.get("nexus-session")?.value;
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : cookie;
  if (!token) throw new AuthError();
  const claims = verifyToken(token);
  try {
    return await db.user.upsert({
      where: { authSubject: claims.sub! },
      create: { authSubject: claims.sub!, email: claims.email!, name: typeof claims.name === "string" ? claims.name.slice(0, 200) : null },
      update: { email: claims.email!, name: typeof claims.name === "string" ? claims.name.slice(0, 200) : undefined },
      select: { id: true, email: true, name: true },
    });
  } catch {
    // Do not leak database error messages or distinguish another user's email registration.
    throw new AuthError("Unable to resolve authenticated account", 503);
  }
}

export function authFailure(error: unknown) {
  if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
  return Response.json({ error: "Request could not be completed" }, { status: 500 });
}
