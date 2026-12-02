import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { setDisabled } from "../../actions";
import { Banner, Table, fmt, money } from "@/components/ui";
export default async function Page({ params, searchParams: q }: { params: { id: string }; searchParams: Record<string, string | undefined> }) {
  const u = await db.user.findUnique({ where: { id: params.id }, include: { orders: { include: { product: true }, orderBy: { createdAt: "desc" } }, licenses: { include: { product: true }, orderBy: { createdAt: "desc" } }, tickets: { orderBy: { createdAt: "desc" } } } });
  if (!u) notFound();
  const act = await db.auditLog.findMany({ where: { actorId: u.id }, orderBy: { createdAt: "desc" }, take: 10 });
  return (<><h1 className="text-2xl font-black">{u.username}</h1><Banner err={q.err} ok={q.ok} />
    <div className="glass p-5 text-sm flex flex-wrap gap-x-8 gap-y-2 items-center"><span>{u.email}</span><span>Role: {u.role}</span><span>Joined {fmt(u.createdAt)}</span><span>{u.disabled ? "Disabled" : "Active"}</span>
      <form action={setDisabled} className="ml-auto"><input type="hidden" name="id" value={u.id} /><input type="hidden" name="disabled" value={u.disabled ? "0" : "1"} /><button className="btn btn-o !py-1">{u.disabled ? "Enable account" : "Disable account"}</button></form></div>
    <h2 className="font-bold">Orders</h2><Table head={["Product", "Date", "Amount", "Payment", "Delivery"]}>{u.orders.map((o) => <tr key={o.id}><td>{o.product.name}</td><td>{fmt(o.createdAt)}</td><td>{money(o.amountCents, o.currency)}</td><td>{o.status}</td><td>{o.delivery}</td></tr>)}</Table>
    <h2 className="font-bold">Licenses</h2><Table head={["Product", "Key", "Type", "Status", "Expires"]}>{u.licenses.map((l) => <tr key={l.id}><td>{l.product.name}</td><td className="font-mono text-xs">{l.key}</td><td>{l.type}</td><td>{l.status}</td><td>{fmt(l.expiresAt)}</td></tr>)}</Table>
    <h2 className="font-bold">Tickets</h2><Table head={["Subject", "Status", "Opened"]}>{u.tickets.map((t) => <tr key={t.id}><td>{t.subject}</td><td>{t.status}</td><td>{fmt(t.createdAt)}</td></tr>)}</Table>
    <h2 className="font-bold">Recent activity</h2><Table head={["Action", "When"]}>{act.map((a) => <tr key={a.id}><td>{a.action}</td><td>{a.createdAt.toLocaleString("en-GB")}</td></tr>)}</Table></>);
}
