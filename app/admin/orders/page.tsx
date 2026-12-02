import { db } from "@/lib/db";
import { adminDeliver } from "../integrations";
import { Banner, Pager, Table, fmt, inp, money } from "@/components/ui";
export default async function Page({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const page = Math.max(1, parseInt(q.page ?? "1") || 1), term = (q.q ?? "").trim(), st = q.status ?? "";
  const where = { ...(term ? { OR: [{ invoiceRef: { contains: term.toUpperCase() } }, { user: { username: { contains: term, mode: "insensitive" as const } } }] } : {}), ...(st ? { status: st as "PAID" } : {}) };
  const [rows, n] = await Promise.all([db.order.findMany({ where, include: { user: true, product: true }, orderBy: { createdAt: "desc" }, skip: (page - 1) * 25, take: 25 }), db.order.count({ where })]);
  return (<><h1 className="text-2xl font-black">Orders</h1><Banner err={q.err} ok={q.ok} />
    <form className="flex gap-3"><input name="q" defaultValue={term} placeholder="Invoice ID or username" className={inp + " !mt-0"} /><select name="status" defaultValue={st} className={inp + " !mt-0 !w-40"}><option value="">All</option>{["PENDING", "PAID", "FAILED", "REFUNDED"].map((x) => <option key={x}>{x}</option>)}</select><button className="btn btn-o">Filter</button></form>
    <Table head={["Invoice", "Customer", "Product", "Amount", "Payment", "Delivery", "Date", ""]}>{rows.map((o) => <tr key={o.id}><td className="font-mono text-xs">{o.invoiceRef ?? "—"}</td><td>{o.user.username}</td><td>{o.product.name}</td><td>{money(o.amountCents, o.currency)}</td><td>{o.status}</td><td>{o.delivery}</td><td>{fmt(o.createdAt)}</td>
      <td>{o.status === "PAID" && o.delivery !== "DELIVERED" && <form action={adminDeliver}><input type="hidden" name="id" value={o.id} /><button className="btn btn-o !py-1 text-xs">{o.delivery === "AWAITING_APPROVAL" ? "Approve & deliver" : "Deliver now"}</button></form>}</td></tr>)}</Table>
    <Pager base={`/admin/orders?q=${encodeURIComponent(term)}&status=${st}`} page={page} pages={Math.ceil(n / 25)} /></>);
}
