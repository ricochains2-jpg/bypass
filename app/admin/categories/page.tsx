import { db } from "@/lib/db";
import { deleteCategory, saveCategory } from "../actions";
import { Banner, Table, inp } from "@/components/ui";
export default async function Page({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const cats = await db.category.findMany({ include: { _count: { select: { products: true } } }, orderBy: { name: "asc" } });
  return (<><h1 className="text-2xl font-black">Categories</h1><Banner err={q.err} ok={q.ok} />
    <form action={saveCategory} className="glass p-5 flex gap-3 items-end"><label className="text-xs text-fog flex-1">New category<input name="name" required maxLength={40} className={inp} /></label><button className="btn btn-w">Add</button></form>
    <Table head={["Name", "Products", ""]}>{cats.map((c) => <tr key={c.id}><td>{c.name}</td><td>{c._count.products}</td><td><form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><button className="text-fog hover:text-white text-xs">Delete</button></form></td></tr>)}</Table></>);
}
