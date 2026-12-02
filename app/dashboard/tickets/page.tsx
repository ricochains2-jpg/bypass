import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Empty, Table, fmt } from "@/components/ui";
export default async function Tickets() {
  const u = (await getUser())!;
  const ts = await db.ticket.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" } });
  return (<div className="space-y-5"><h1 className="text-2xl font-black">Support Tickets</h1>
    {ts.length === 0 ? <Empty t="No tickets. Creating and replying to tickets arrives in Stage 6." /> :
      <Table head={["Subject", "Category", "Status", "Opened"]}>{ts.map((t) => <tr key={t.id}><td>{t.subject}</td><td>{t.category}</td><td>{t.status}</td><td>{fmt(t.createdAt)}</td></tr>)}</Table>}</div>);
}
