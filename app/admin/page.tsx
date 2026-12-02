import { db } from "@/lib/db";
import { Stat, Table, fmt, money } from "@/components/ui";
export default async function Overview() {
  const since = new Date(Date.now() - 7 * 864e5);
  const [paidAgg, customers, orders, active, keys, pending, tickets, paid, failed, recentO, recentU, recentL, week, cfg] = await Promise.all([
    db.order.aggregate({ _sum: { amountCents: true }, where: { status: "PAID" } }), db.user.count(), db.order.count(),
    db.license.count({ where: { status: "ACTIVE" } }), db.license.count(),
    db.order.count({ where: { status: "PAID", delivery: { in: ["PENDING", "AWAITING_APPROVAL"] } } }),
    db.ticket.count({ where: { status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    db.order.count({ where: { status: "PAID" } }), db.order.count({ where: { status: "FAILED" } }),
    db.order.findMany({ take: 5, orderBy: { createdAt: "desc" }, include: { product: true, user: true } }),
    db.user.findMany({ take: 5, orderBy: { createdAt: "desc" } }),
    db.license.findMany({ take: 5, orderBy: { createdAt: "desc" }, include: { product: true } }),
    db.order.findMany({ where: { status: "PAID", createdAt: { gte: since } }, select: { amountCents: true, createdAt: true } }),
    db.setting.findMany({ where: { key: { in: ["stripe.connected", "discord.connected"] } } }),
  ]);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() - (6 - i) * 864e5); return { l: d.toLocaleDateString("en-GB", { weekday: "short" }), k: d.toDateString(), v: 0 }; });
  for (const o of week) { const d = days.find((x) => x.k === o.createdAt.toDateString()); if (d) d.v += o.amountCents; }
  const max = Math.max(1, ...days.map((d) => d.v)); const on = (k: string) => cfg.some((c) => c.key === k && c.value === "1") ? "Connected" : "Not configured";
  return (<>
    <h1 className="text-2xl font-black">Overview</h1>
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
      <Stat l="Total revenue" v={money(paidAgg._sum.amountCents ?? 0, "usd")} /><Stat l="Customers" v={customers} /><Stat l="Orders" v={orders} />
      <Stat l="Active licenses" v={active} /><Stat l="Keys generated" v={keys} /><Stat l="Pending deliveries" v={pending} />
      <Stat l="Open tickets" v={tickets} /><Stat l="Successful payments" v={paid} /><Stat l="Failed payments" v={failed} /></div>
    <div className="glass p-5"><p className="text-xs text-fog mb-3">Revenue, last 7 days</p>
      <div className="flex items-end gap-3 h-32">{days.map((d) => <div key={d.k} className="flex-1 text-center text-xs text-fog"><div className="bg-white/80 rounded-t" style={{ height: `${(d.v / max) * 100}%`, minHeight: 2 }} /><p className="mt-1">{d.l}</p></div>)}</div></div>
    <div className="grid grid-cols-2 gap-4"><div className="glass p-4 text-sm">Stripe: <b>{on("stripe.connected")}</b></div><div className="glass p-4 text-sm">Discord bot: <b>{on("discord.connected")}</b></div></div>
    <h2 className="font-bold">Recent orders</h2>
    <Table head={["User", "Product", "Amount", "Status"]}>{recentO.map((o) => <tr key={o.id}><td>{o.user.username}</td><td>{o.product.name}</td><td>{money(o.amountCents, o.currency)}</td><td>{o.status}</td></tr>)}</Table>
    <div className="grid md:grid-cols-2 gap-5"><div><h2 className="font-bold mb-3">New customers</h2><Table head={["User", "Joined"]}>{recentU.map((u) => <tr key={u.id}><td>{u.username}</td><td>{fmt(u.createdAt)}</td></tr>)}</Table></div>
      <div><h2 className="font-bold mb-3">Latest keys</h2><Table head={["Product", "Type", "Created"]}>{recentL.map((l) => <tr key={l.id}><td>{l.product.name}</td><td>{l.type}</td><td>{fmt(l.createdAt)}</td></tr>)}</Table></div></div>
  </>);
}
