import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { botGate, resolveClaim } from "@/lib/botauth";
import { getC } from "@/lib/config";
import { audit } from "@/lib/auth";
import { deliverOrder } from "@/lib/delivery";
import { notifyStaff } from "@/lib/discord";
export async function POST(req: Request) {
  const g = await botGate(req); if (g) return g;
  const c = await resolveClaim(req); if (c.res) return c.res;
  const o = c.order!;
  await db.order.updateMany({ where: { id: o.id, claimedDiscordId: null }, data: { claimedDiscordId: c.discordId } }); // first Discord account to claim owns the claim
  if (o.delivery !== "DELIVERED" && (await getC("delivery.manualApproval")) === "1") {
    await db.order.update({ where: { id: o.id }, data: { delivery: "AWAITING_APPROVAL" } });
    await notifyStaff("delivery.needs_approval", { invoiceRef: o.invoiceRef, product: o.product.name, username: o.user.username });
    return NextResponse.json({ status: "awaiting_approval" }, { status: 202 });
  }
  const r = await deliverOrder(o.id, "discord:" + c.discordId, "discord");
  await audit("discord.deliver", undefined, { orderId: o.id, ok: r.ok });
  if (!r.ok) return NextResponse.json({ status: "error", error: r.error }, { status: 500 });
  return NextResponse.json({ status: "delivered", product: o.product.name, key: r.key, alreadyDelivered: r.already });
}
