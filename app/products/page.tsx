import Link from "next/link";
import { db } from "@/lib/db";
import { price } from "@/components/ui";
export default async function Products({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const ps = await db.product.findMany({ where: { active: true, ...(q.cat ? { category: { slug: q.cat } } : {}) }, include: { category: true }, orderBy: { createdAt: "desc" } });
  return (<main className="mx-auto max-w-6xl px-5 py-12"><h1 className="text-3xl font-black mb-8">Products</h1>
    {ps.length === 0 ? <p className="glass p-10 text-center text-fog">No products yet.</p> : <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">{ps.map((p) => <Link key={p.id} href={`/products/${p.slug}`} className="glass glow p-5">{p.imageUrl && <img src={p.imageUrl} alt="" className="rounded-lg mb-3 w-full h-40 object-cover" />}<p className="text-xs text-fog">{p.category.name}</p><p className="font-semibold">{p.name}</p><p className="text-fog mt-1">${(price(p.priceCents, p.discountPct) / 100).toFixed(2)}</p></Link>)}</div>}</main>);
}
