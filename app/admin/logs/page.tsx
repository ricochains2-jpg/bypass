import { db } from "@/lib/db";
import { Pager, Table } from "@/components/ui";
export default async function Page({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const page = Math.max(1, parseInt(q.page ?? "1") || 1);
  const [logs, n] = await Promise.all([db.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50 }), db.auditLog.count()]);
  return (<><h1 className="text-2xl font-black">System Logs</h1><Table head={["Time", "Action", "Actor", "Target / details"]}>{logs.map((l) => <tr key={l.id}><td className="whitespace-nowrap">{l.createdAt.toLocaleString("en-GB")}</td><td>{l.action}</td><td className="font-mono text-xs">{l.actorId?.slice(-6) ?? "—"}</td><td className="font-mono text-xs">{l.meta ? JSON.stringify(l.meta) : l.targetId ?? ""}</td></tr>)}</Table><Pager base="/admin/logs" page={page} pages={Math.ceil(n / 50)} /></>);
}
