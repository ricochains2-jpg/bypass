import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";
import { z } from "zod";
import { db } from "./db";
import { audit, clientIp, limited } from "./auth";
import { getC } from "./config";
const j = (status: string, code: number) => NextResponse.json({ status }, { status: code });
export async function botGate(req: Request) {
  if (limited("bot:" + clientIp(), 120)) return j("rate_limited", 429);
  const secret = await getC("discord.inboundSecret");
  if (!secret) return j("not_configured", 503);
  const got = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  const h = (x: string) => createHash("sha256").update(x).digest();
  if (!timingSafeEqual(h(got), h(secret))) { await audit("discord.auth_failed"); return j("unauthorized", 401); }
  return null;
}
export const ClaimBody = z.object({ invoiceRef: z.string().min(6).max(40), username: z.string().min(1).max(40), discordId: z.string().regex(/^\d{5,25}$/) });
// Ownership rules: invoice must exist, the stated website username must own it, and only one Discord account may ever claim it.
export async function resolveClaim(req: Request) {
  const p = ClaimBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return { res: j("bad_request", 400) };
  const { invoiceRef, username, discordId } = p.data;
  const order = await db.order.findUnique({ where: { invoiceRef: invoiceRef.trim().toUpperCase() }, include: { user: true, product: true } });
  if (!order) return { res: j("not_found", 404) };
  if (order.user.username.toLowerCase() !== username.toLowerCase()) { await audit("discord.claim_denied", undefined, { orderId: order.id }); return { res: j("not_owner", 403) }; }
  if (order.claimedDiscordId && order.claimedDiscordId !== discordId) { await audit("discord.claim_denied", undefined, { orderId: order.id, why: "other_discord" }); return { res: j("claimed_by_other", 403) }; }
  if (order.status !== "PAID") return { res: j(order.status === "REFUNDED" ? "refunded" : "unpaid", 402) };
  return { order, discordId };
}
