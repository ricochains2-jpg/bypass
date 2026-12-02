import Link from "next/link";
import { db } from "@/lib/db";
import { Pager, Table, fmt, inp } from "@/components/ui";
export default async function Page({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const page = Math.max(1, parseInt(q.page ?? "1") || 1), term = (q.q ?? "").trim();
  const where = term ? { OR: [{ username: { contains: term, mode: "insensitive" as const } }, { email: { contains: term, mode: "insensitive" as const } }] } : {};
  const [users, n] = await Promise.all([db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 20, take: 20, include: { _count: { select: { orders: true, licenses: true } } } }), db.user.count({ where })]);
  return (<><h1 className="text-2xl font-black">Customers</h1>
    <form className="flex gap-3"><input name="q" defaultValue={term} placeholder="Search username or email" className={inp + " !mt-0"} /><button className="btn btn-o">Search</button></form>
    <Table head={["User", "Email", "Role", "Orders", "Keys", "Joined", "Status"]}>{users.map((u) => <tr key={u.id}><td><Link href={`/admin/customers/${u.id}`} className="underline">{u.username}</Link></td><td>{u.email}</td><td>{u.role}</td><td>{u._count.orders}</td><td>{u._count.licenses}</td><td>{fmt(u.createdAt)}</td><td>{u.disabled ? "Disabled" : "Active"}</td></tr>)}</Table>
    <Pager base={`/admin/customers?q=${encodeURIComponent(term)}`} page={page} pages={Math.ceil(n / 20)} /></>);
}
