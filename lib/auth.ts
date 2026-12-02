import { cookies, headers } from "next/headers";
import { createHash, randomBytes } from "crypto";
import argon2 from "argon2";
import { db } from "./db";

export const COOKIE = "byp_session";
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
export const hashPassword = (p: string) => argon2.hash(p, { type: argon2.argon2id });
export const checkPassword = (h: string, p: string) => argon2.verify(h, p).catch(() => false);

export async function createSession(userId: string, remember: boolean) {
  const token = randomBytes(32).toString("base64url");
  const ttl = remember ? 30 * 864e5 : 864e5;
  const h = headers();
  await db.session.create({ data: { tokenHash: sha(token), userId, expiresAt: new Date(Date.now() + ttl),
    ip: h.get("x-forwarded-for")?.split(",")[0] ?? null, userAgent: h.get("user-agent")?.slice(0, 200) ?? null } });
  cookies().set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/",
    ...(remember ? { maxAge: ttl / 1000 } : {}) });
}
export async function destroySession() {
  const t = cookies().get(COOKIE)?.value;
  if (t) await db.session.deleteMany({ where: { tokenHash: sha(t) } });
  cookies().delete(COOKIE);
}
export async function getSession() {
  const t = cookies().get(COOKIE)?.value;
  if (!t) return null;
  const s = await db.session.findUnique({ where: { tokenHash: sha(t) }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || s.user.disabled) return null;
  return s;
}
export async function getUser() { return (await getSession())?.user ?? null; }

// Same-origin check for state-changing requests (CSRF defence on top of SameSite=Lax)
export function sameOrigin() {
  const h = headers(); const o = h.get("origin");
  return !!o && new URL(o).host === h.get("host");
}
// Simple in-memory limiter. Single instance only — swap for Redis if you scale out.
const hits = new Map<string, number[]>();
export function limited(key: string, max = 8, windowMs = 60_000) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(key, arr);
  return arr.length > max;
}
export const clientIp = () => headers().get("x-forwarded-for")?.split(",")[0] ?? "local";
export const audit = (action: string, actorId?: string, meta?: object) =>
  db.auditLog.create({ data: { action, actorId, meta: meta as object | undefined } });
