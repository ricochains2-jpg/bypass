import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Empty, Table, fmt, money } from "@/components/ui";
export default async function Orders() {
  const u = (await getUser())!;
  const orders = await db.order.findMany({ where: { userId: u.id }, include: { product: true }, orderBy: { createdAt: "desc" } });
  return (<div className="space-y-5"><h1 className="text-2xl font-black">Orders</h1><p className="text-xs text-fog">Payment status updates only after Stripe confirms it — refresh in a few seconds after paying. Then open a delivery ticket and give the Discord bot your invoice ID.</p>
    {orders.length === 0 ? <Empty t="You have no orders yet." /> :
      <Table head={["Order", "Product", "Date", "Amount", "Payment", "Delivery", "Invoice"]}>{orders.map((o) => <tr key={o.id}><td className="font-mono text-xs">{o.id.slice(-8)}</td><td>{o.product.name}</td><td>{fmt(o.createdAt)}</td><td>{money(o.amountCents, o.currency)}</td><td>{o.status}</td><td>{o.delivery}</td><td className="font-mono text-xs">{o.invoiceRef ?? "—"}</td></tr>)}</Table>}</div>);
}
