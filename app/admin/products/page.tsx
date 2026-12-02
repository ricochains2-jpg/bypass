import { db } from "@/lib/db";
import ProductForm from "@/components/ProductForm";
import { Banner, money } from "@/components/ui";
export default async function Page({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const [ps, cats] = await Promise.all([db.product.findMany({ include: { category: true }, orderBy: { createdAt: "desc" } }), db.category.findMany({ orderBy: { name: "asc" } })]);
  return (<><h1 className="text-2xl font-black">Products</h1><Banner err={q.err} ok={q.ok} />
    {cats.length === 0 ? <p className="glass p-5 text-fog">Create a category first.</p> : <details className="glass p-5"><summary className="cursor-pointer font-bold">+ New product</summary><div className="mt-4"><ProductForm p={null} cats={cats} /></div></details>}
    {ps.map((p) => <details key={p.id} className="glass p-5"><summary className="cursor-pointer flex justify-between"><span className="font-semibold">{p.name} <span className="text-fog text-xs">· {p.category.name}{p.featured && " · featured"}{!p.active && " · disabled"}</span></span><span>{money(p.priceCents, "usd")}</span></summary><div className="mt-4"><ProductForm p={p} cats={cats} /></div></details>)}</>);
}
