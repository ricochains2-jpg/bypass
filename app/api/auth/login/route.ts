import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, checkPassword, clientIp, createSession, limited, sameOrigin } from "@/lib/auth";
const schema = z.object({ identifier: z.string().min(1).max(120), password: z.string().min(1).max(200), remember: z.boolean().optional() });
export async function POST(req: Request) {
  if (!sameOrigin()) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  if (limited("login:" + clientIp(), 8)) return NextResponse.json({ error: "Too many attempts, wait a minute" }, { status: 429 });
  const p = schema.safeParse(await req.json().catch(() => null));
  const fail = () => NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  if (!p.success) return fail();
  const id = p.data.identifier.trim();
  const u = await db.user.findFirst({ where: { OR: [{ username: { equals: id, mode: "insensitive" } }, { email: id.toLowerCase() }] } });
  if (!u || u.disabled || !(await checkPassword(u.passwordHash, p.data.password))) { await audit("auth.login_failed", u?.id); return fail(); }
  await createSession(u.id, !!p.data.remember);
  await audit("auth.login", u.id);
  return NextResponse.json({ ok: true, role: u.role });
}
