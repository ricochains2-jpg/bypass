import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, clientIp, createSession, hashPassword, limited, sameOrigin } from "@/lib/auth";
const schema = z.object({
  username: z.string().regex(/^[a-zA-Z0-9_]{3,20}$/, "Username: 3-20 letters, numbers or _"),
  email: z.string().email().max(120),
  password: z.string().min(10, "Password must be at least 10 characters").max(200),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { message: "Passwords do not match" });
export async function POST(req: Request) {
  if (!sameOrigin()) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  if (limited("reg:" + clientIp(), 5)) return NextResponse.json({ error: "Too many attempts, wait a minute" }, { status: 429 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0].message }, { status: 400 });
  const { username, email, password } = p.data;
  const taken = await db.user.findFirst({ where: { OR: [{ username: { equals: username, mode: "insensitive" } }, { email: email.toLowerCase() }] } });
  if (taken) return NextResponse.json({ error: "Username or email already in use" }, { status: 409 });
  const u = await db.user.create({ data: { username, email: email.toLowerCase(), passwordHash: await hashPassword(password) } });
  await createSession(u.id, false);
  await audit("auth.register", u.id);
  return NextResponse.json({ ok: true });
}
