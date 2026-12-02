import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { Banner, price } from "@/components/ui";
import { createCheckout } from "./actions";
export default async function Product({ params, searchParams: q }: { params: { slug: string }; searchParams: Record<string, string | undefined> }) {
  const p = await db.product.findUnique({ where: { slug: params.slug }, include: { category: true } });
  if (!p || !p.active) notFound();
  return (<main className="mx-auto max-w-4xl px-5 py-12 grid md:grid-cols-2 gap-8">{p.imageUrl && <img src={p.imageUrl} alt="" className="glass p-2 w-full" />}
    <div className="space-y-4"><p className="text-xs text-fog">{p.category.name}</p><h1 className="text-3xl font-black">{p.name}</h1><p className="text-fog whitespace-pre-line">{p.description}</p>
      <p className="text-2xl font-bold">${(price(p.priceCents, p.discountPct) / 100).toFixed(2)} {p.discountPct > 0 && <span className="text-sm text-fog line-through">${(p.priceCents / 100).toFixed(2)}</span>}</p>
      <Banner err={q.err} />
      <form action={createCheckout}><input type="hidden" name="slug" value={p.slug} /><button disabled={p.stock === 0} className="btn btn-w disabled:opacity-50">{p.stock === 0 ? "Out of stock" : "Buy now"}</button></form></div></main>);
}
