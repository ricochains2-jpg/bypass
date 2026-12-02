import { Prisma } from "@prisma/client";
import { db } from "./db";
import { newKey } from "./keys";
const dup = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
// Idempotent: the unique DeliveryLog key `deliver:<orderId>` makes a second delivery impossible.
export async function deliverOrder(orderId: string, by: string, channel: "discord" | "admin") {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { product: true } });
  if (!order) return { ok: false as const, error: "not_found" };
  if (order.status !== "PAID") return { ok: false as const, error: "not_paid" };
  const existing = await db.license.findFirst({ where: { orderId } });
  if (existing && order.delivery === "DELIVERED") return { ok: true as const, key: existing.key, already: true };
  try {
    const key = await db.$transaction(async (tx) => {
      await tx.deliveryLog.create({ data: { orderId, idempotencyKey: `deliver:${orderId}`, channel, ok: true, detail: by } });
      let lic = existing;
      if (order.product.requiresLicense && !lic) {
        const pool = await tx.license.findFirst({ where: { productId: order.productId, status: "UNASSIGNED", userId: null, orderId: null }, orderBy: { createdAt: "asc" } });
        if (pool) {
          const c = await tx.license.updateMany({ where: { id: pool.id, userId: null, orderId: null, status: "UNASSIGNED" }, data: { userId: order.userId, orderId, status: "ACTIVE", type: "PURCHASED" } });
          if (c.count === 1) lic = await tx.license.findUnique({ where: { id: pool.id } });
        }
        if (!lic) lic = await tx.license.create({ data: { key: newKey(), productId: order.productId, userId: order.userId, orderId, type: "PURCHASED", status: "ACTIVE", activationLimit: 1 } });
      }
      await tx.order.update({ where: { id: orderId }, data: { delivery: "DELIVERED" } });
      return lic?.key ?? null;
    });
    return { ok: true as const, key, already: false };
  } catch (e) {
    if (dup(e)) { const l = await db.license.findFirst({ where: { orderId } }); return { ok: true as const, key: l?.key ?? null, already: true }; }
    await db.deliveryLog.create({ data: { orderId, idempotencyKey: `fail:${orderId}:${Date.now()}`, channel, ok: false, detail: String((e as Error).message).slice(0, 200) } });
    await db.order.update({ where: { id: orderId }, data: { delivery: "FAILED" } });
    return { ok: false as const, error: "internal" };
  }
}
