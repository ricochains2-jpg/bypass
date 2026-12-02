import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CopyButton } from "@/components/Client";
import { Empty, Table, fmt } from "@/components/ui";
export default async function Licenses() {
  const u = (await getUser())!;
  const ls = await db.license.findMany({ where: { userId: u.id }, include: { product: true }, orderBy: { createdAt: "desc" } });
  return (<div className="space-y-5"><h1 className="text-2xl font-black">Licenses</h1>
    {ls.length === 0 ? <Empty t="No licenses yet. Keys appear here after delivery." /> :
      <Table head={["Product", "Key", "Status", "Activations", "Created", "Expires", ""]}>{ls.map((l) => <tr key={l.id}><td>{l.product.name}{l.type === "ADMIN_GENERATED" && <span className="ml-2 text-xs text-fog">Admin</span>}</td><td className="font-mono text-xs">{l.key}</td><td>{l.status}</td><td>{l.activations}/{l.activationLimit}</td><td>{fmt(l.createdAt)}</td><td>{fmt(l.expiresAt)}</td><td><CopyButton text={l.key} /></td></tr>)}</Table>}</div>);
}
