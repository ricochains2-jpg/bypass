"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { stripeCtx } from "@/lib/stripe";
export async function createCheckout(f: FormData) {
  const slug = String(f.get("slug") ?? ""); const back = (m: string): never => redirect(`/products/${slug}?err=${encodeURIComponent(m)}`);
  const u = await getUser(); if (!u) redirect("/login");
  const p = await db.product.findUnique({ where: { slug } });
  if (!p || !p.active) return back("Product unavailable");
  if (p.stock === 0) return back("Out of stock");
  const amount = Math.round((p.priceCents * (100 - p.discountPct)) / 100); // price always computed server-side
  if (amount < 50) return back("Price is below the Stripe minimum");
  let url: string | null = null;
  try {
    const { stripe, currency } = await stripeCtx();
    const o = await db.order.create({ data: { userId: u.id, productId: p.id, amountCents: amount, currency } });
    const base = process.env.APP_URL || "http://localhost:3000";
    try {
      const s = await stripe.checkout.sessions.create({ mode: "payment", client_reference_id: o.id, customer_email: u.email,
        line_items: [{ quantity: 1, price_data: { currency, unit_amount: amount, product_data: { name: p.name } } }],
        metadata: { orderId: o.id }, payment_intent_data: { metadata: { orderId: o.id } },
        success_url: `${base}/dashboard/orders?checkout=return`, cancel_url: `${base}/products/${p.slug}` });
      await db.order.update({ where: { id: o.id }, data: { stripeSessionId: s.id } }); url = s.url;
    } catch (e) { await db.order.update({ where: { id: o.id }, data: { status: "FAILED" } }); throw e; }
  } catch { return back("Payments are not available right now"); }
  redirect(url!);
}
