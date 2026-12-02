import { NextResponse } from "next/server";
import Stripe from "stripe";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getC, setC } from "@/lib/config";
import { audit } from "@/lib/auth";
import { newInvoice } from "@/lib/keys";
import { notifyStaff } from "@/lib/discord";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const raw = await req.text(), sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "no signature" }, { status: 400 });
  const secrets = (await Promise.all([getC("stripe.test.whsec"), getC("stripe.live.whsec")])).filter(Boolean) as string[];
  let ev: Stripe.Event | null = null;
  for (const s of secrets) { try { ev = Stripe.webhooks.constructEvent(raw, sig, s); break; } catch { /* try next secret */ } }
  if (!ev) return NextResponse.json({ error: "bad signature" }, { status: 400 });
  const mode = (await getC("stripe.mode")) === "live";
  if (ev.livemode !== mode) return NextResponse.json({ ignored: "other mode" });
  await setC("stripe.lastWebhook", new Date().toISOString());
  try { await db.paymentEvent.create({ data: { stripeEventId: ev.id, type: ev.type, status: "received" } }); }
  catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return NextResponse.json({ duplicate: true }); throw e; }
  try {
    const note = await handle(ev);
    await db.paymentEvent.update({ where: { stripeEventId: ev.id }, data: { status: note.status, orderId: note.orderId, amountCents: note.amount } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    await db.paymentEvent.delete({ where: { stripeEventId: ev.id } }).catch(() => {}); // let Stripe retry
    await audit("stripe.webhook_error", undefined, { type: ev.type, error: String((e as Error).message).slice(0, 150) });
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}
type Note = { status: string; orderId?: string; amount?: number };
async function handle(ev: Stripe.Event): Promise<Note> {
  if (ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") {
    const s = ev.data.object as Stripe.Checkout.Session; const id = s.metadata?.orderId;
    if (s.payment_status !== "paid" || !id) return { status: "ignored", orderId: id };
    const o = await db.order.findUnique({ where: { id }, include: { product: true, user: true } });
    if (!o) return { status: "unknown_order" };
    if (o.status === "PAID") return { status: "already_paid", orderId: id };
    // Never trust the event blindly: the amount, currency and session must match what we created server-side.
    if (s.id !== o.stripeSessionId || s.amount_total !== o.amountCents || s.currency !== o.currency) {
      await audit("payment.mismatch", undefined, { orderId: id }); return { status: "mismatch", orderId: id, amount: s.amount_total ?? undefined };
    }
    const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null;
    const ref = newInvoice();
    const r = await db.$transaction(async (tx) => {
      const c = await tx.order.updateMany({ where: { id, status: { in: ["PENDING", "FAILED"] } }, data: { status: "PAID", stripePaymentIntent: pi, invoiceRef: ref } });
      if (c.count) await tx.product.updateMany({ where: { id: o.productId, stock: { gt: 0 } }, data: { stock: { decrement: 1 } } });
      return c.count;
    });
    if (r) { await audit("payment.success", o.userId, { orderId: id }); await notifyStaff("order.paid", { invoiceRef: ref, product: o.product.name, username: o.user.username, amountCents: o.amountCents, currency: o.currency }); }
    return { status: "paid", orderId: id, amount: o.amountCents };
  }
  if (ev.type === "checkout.session.async_payment_failed" || ev.type === "checkout.session.expired") {
    const id = (ev.data.object as Stripe.Checkout.Session).metadata?.orderId;
    if (id) { await db.order.updateMany({ where: { id, status: "PENDING" }, data: { status: "FAILED" } }); await audit("payment.failed", undefined, { orderId: id }); }
    return { status: "failed", orderId: id };
  }
  if (ev.type === "payment_intent.payment_failed") {
    const id = (ev.data.object as Stripe.PaymentIntent).metadata?.orderId;
    if (id) { await db.order.updateMany({ where: { id, status: "PENDING" }, data: { status: "FAILED" } }); await audit("payment.failed", undefined, { orderId: id }); }
    return { status: "failed", orderId: id };
  }
  if (ev.type === "charge.refunded") {
    const c = ev.data.object as Stripe.Charge; const pi = typeof c.payment_intent === "string" ? c.payment_intent : c.payment_intent?.id;
    const o = pi ? await db.order.findUnique({ where: { stripePaymentIntent: pi } }) : null;
    if (o && c.refunded) { // full refund: mark refunded and revoke the key
      await db.order.update({ where: { id: o.id }, data: { status: "REFUNDED" } });
      await db.license.updateMany({ where: { orderId: o.id }, data: { status: "REVOKED" } });
      await audit("payment.refunded", o.userId, { orderId: o.id });
    }
    return { status: o ? "refunded" : "unknown_order", orderId: o?.id, amount: c.amount_refunded };
  }
  return { status: "ignored" };
}
