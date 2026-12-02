import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Stat, Empty, Table, fmt, money } from "@/components/ui";
export default async function Overview() {
  const u = (await getUser())!;
  const [orders, licenses, pending, tickets, recent] = await Promise.all([
    db.order.count({ where: { userId: u.id } }),
    db.license.count({ where: { userId: u.id, status: "ACTIVE" } }),
    db.order.count({ where: { userId: u.id, status: "PAID", delivery: { in: ["PENDING", "AWAITING_APPROVAL"] } } }),
    db.ticket.count({ where: { userId: u.id, status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    db.order.findMany({ where: { userId: u.id }, include: { product: true }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  return (<div className="space-y-6">
    <h1 className="text-2xl font-black">Welcome back, {u.username}</h1>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><Stat l="Total orders" v={orders} /><Stat l="Active licenses" v={licenses} /><Stat l="Pending deliveries" v={pending} /><Stat l="Open tickets" v={tickets} /></div>
    <h2 className="font-bold">Recent purchases</h2>
    {recent.length === 0 ? <Empty t="No purchases yet." /> : <Table head={["Product", "Date", "Amount", "Status"]}>{recent.map((o) => <tr key={o.id}><td>{o.product.name}</td><td>{fmt(o.createdAt)}</td><td>{money(o.amountCents, o.currency)}</td><td>{o.status}</td></tr>)}</Table>}
  </div>);
}
