import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, checkPassword, getUser, hashPassword, sameOrigin } from "@/lib/auth";
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("username"), username: z.string().regex(/^[a-zA-Z0-9_]{3,20}$/) }),
  z.object({ action: z.literal("password"), current: z.string(), next: z.string().min(10).max(200) }),
]);
export async function POST(req: Request) {
  if (!sameOrigin()) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid input (password needs 10+ characters)" }, { status: 400 });
  if (p.data.action === "username") {
    if (await db.user.findFirst({ where: { username: { equals: p.data.username, mode: "insensitive" }, NOT: { id: u.id } } }))
      return NextResponse.json({ error: "Username taken" }, { status: 409 });
    await db.user.update({ where: { id: u.id }, data: { username: p.data.username } });
    await audit("account.username", u.id);
  } else {
    if (!(await checkPassword(u.passwordHash, p.data.current))) return NextResponse.json({ error: "Current password is wrong" }, { status: 403 });
    await db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(p.data.next) } });
    await db.session.deleteMany({ where: { userId: u.id } }); // sign out everywhere, including here
    await audit("account.password", u.id);
  }
  return NextResponse.json({ ok: true });
}
