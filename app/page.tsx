import Link from "next/link";
import { db } from "@/lib/db";
import { getSite } from "@/lib/settings";
import { price } from "@/components/ui";
export default async function Home() {
  const [s, cats, featured] = await Promise.all([getSite(), db.category.findMany({ orderBy: { name: "asc" } }), db.product.findMany({ where: { active: true, featured: true }, take: 6 })]);
  const faq = s.faq.split("\n").map((l) => l.split("|")).filter((x) => x.length >= 2);
  return (<main className="mx-auto max-w-6xl px-5">
    <section className="grid md:grid-cols-2 gap-10 items-center py-20"><div>
      <p className="text-fog text-sm tracking-[.3em]">{s.siteName.toUpperCase()}</p><h1 className="mt-4 text-5xl md:text-6xl font-black leading-tight">{s.headline}</h1><p className="mt-5 text-fog max-w-md">{s.description}</p>
      <div className="mt-8 flex gap-3"><Link href="/products" className="btn btn-w">Browse Products</Link><Link href="/register" className="btn btn-o">Create Account</Link></div></div>
      <div className="glass glow p-3"><img src="/logo.png" alt="Bypass Services" className="rounded-xl w-full" /></div></section>
    {featured.length > 0 && <section className="pb-16"><h2 className="text-2xl font-bold mb-6">Featured</h2><div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">{featured.map((p) => <Link key={p.id} href={`/products/${p.slug}`} className="glass glow p-5"><p className="font-semibold">{p.name}</p><p className="text-fog mt-1">${(price(p.priceCents, p.discountPct) / 100).toFixed(2)}</p></Link>)}</div></section>}
    <section id="categories" className="pb-16"><h2 className="text-2xl font-bold mb-6">Categories</h2><div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">{cats.map((c) => <Link key={c.id} href={`/products?cat=${c.slug}`} className="glass glow p-6 font-semibold">{c.name}</Link>)}</div></section>
    <section className="pb-16"><h2 className="text-2xl font-bold mb-6">FAQ</h2><div className="space-y-3">{faq.map(([q, a]) => <details key={q} className="glass p-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="text-fog mt-2 text-sm">{a}</p></details>)}</div></section>
    <section className="pb-24"><h2 className="text-2xl font-bold mb-3">Support</h2><p className="text-fog">{s.support}</p></section></main>);
}
