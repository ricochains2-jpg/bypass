import { NextResponse } from "next/server";
import { botGate, resolveClaim } from "@/lib/botauth";
export async function POST(req: Request) {
  const g = await botGate(req); if (g) return g;
  const c = await resolveClaim(req); if (c.res) return c.res;
  const o = c.order!;
  return NextResponse.json({ status: "verified", product: o.product.name, amountCents: o.amountCents, currency: o.currency, paidAt: o.createdAt, delivery: o.delivery });
}
