import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { botGate } from "@/lib/botauth";
// Bot reports whether the DM with the key was actually sent, so staff can see failures.
const B = z.object({ invoiceRef: z.string().max(40), ok: z.boolean(), detail: z.string().max(200).optional() });
export async function POST(req: Request) {
  const g = await botGate(req); if (g) return g;
  const p = B.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ status: "bad_request" }, { status: 400 });
  const o = await db.order.findUnique({ where: { invoiceRef: p.data.invoiceRef.trim().toUpperCase() } });
  if (!o) return NextResponse.json({ status: "not_found" }, { status: 404 });
  await db.deliveryLog.create({ data: { orderId: o.id, idempotencyKey: `report:${o.id}:${Date.now()}`, channel: "discord", ok: p.data.ok, detail: p.data.detail ?? (p.data.ok ? "key sent" : "send failed") } });
  return NextResponse.json({ status: "recorded" });
}
