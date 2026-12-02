import { db } from "@/lib/db";
import { generateKeys, reassignKey, revokeKey, deleteKey } from "../actions";
import CopyAll from "@/components/Copy";
import { Banner, Pager, Table, fmt, inp } from "@/components/ui";
export default async function Page({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const page = Math.max(1, parseInt(q.page ?? "1") || 1), term = (q.q ?? "").trim(), st = q.status ?? "";
  const where = { ...(term ? { OR: [{ key: { contains: term.toUpperCase() } }, { user: { username: { contains: term, mode: "insensitive" as const } } }] } : {}), ...(st ? { status: st as "ACTIVE" } : {}) };
  const [products, rows, n, fresh] = await Promise.all([
    db.product.findMany({ orderBy: { name: "asc" } }),
    db.license.findMany({ where, include: { product: true, user: true }, orderBy: { createdAt: "desc" }, skip: (page - 1) * 25, take: 25 }),
    db.license.count({ where }), q.batch ? db.license.findMany({ where: { batch: q.batch }, orderBy: { createdAt: "asc" } }) : Promise.resolve([]),
  ]);
  return (<><h1 className="text-2xl font-black">Key Management</h1><Banner err={q.err} ok={q.ok} />
    {fresh.length > 0 && <div className="glass p-5"><div className="flex justify-between mb-3"><b>{fresh.length} key(s) generated</b><CopyAll text={fresh.map((k) => k.key).join("\n")} /></div><pre className="text-xs font-mono max-h-48 overflow-auto">{fresh.map((k) => k.key).join("\n")}</pre></div>}
    <form action={generateKeys} className="glass p-5 grid sm:grid-cols-3 gap-3 text-xs text-fog">
      <label>Product<select name="productId" required className={inp}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Quantity<input name="count" type="number" min="1" max="500" defaultValue="1" className={inp} /></label>
      <label>Activation limit<input name="limit" type="number" min="1" defaultValue="1" className={inp} /></label>
      <label>Duration<select name="duration" defaultValue="30d" className={inp}>{["1d", "7d", "30d", "90d", "1y", "life", "custom"].map((d) => <option key={d}>{d}</option>)}</select></label>
      <label>Custom days<input name="customDays" type="number" min="1" className={inp} /></label>
      <label>Or expiry date<input name="expires" type="date" className={inp} /></label>
      <label>Assign to (username/email, optional)<input name="assignTo" className={inp} /></label>
      <label className="sm:col-span-2">Internal notes<input name="notes" maxLength={200} className={inp} /></label>
      <div className="sm:col-span-3 flex gap-3"><button className="btn btn-o">Generate keys</button><button name="mine" value="1" className="btn btn-w">GENERATE KEY FOR MYSELF</button></div>
      <p className="sm:col-span-3">“For myself” assigns to your admin account, marks the key Admin Generated, needs no payment, and caps quantity at 50.</p></form>
    <form className="flex gap-3"><input name="q" defaultValue={term} placeholder="Search key or user" className={inp + " !mt-0"} />
      <select name="status" defaultValue={st} className={inp + " !mt-0 !w-40"}><option value="">All</option>{["UNASSIGNED", "ACTIVE", "EXPIRED", "REVOKED"].map((s) => <option key={s}>{s}</option>)}</select><button className="btn btn-o">Filter</button></form>
    <Table head={["Key", "Product", "User", "Created", "Expires", "Status", "Type", "Actions"]}>{rows.map((l) => <tr key={l.id}>
      <td className="font-mono text-xs">{l.key}</td><td>{l.product.name}</td><td>{l.user?.username ?? "—"}</td><td>{fmt(l.createdAt)}</td><td>{fmt(l.expiresAt)}</td><td>{l.status}</td><td>{l.type === "ADMIN_GENERATED" ? "Admin Generated" : l.type}</td>
      <td className="space-y-1"><div className="flex gap-2 items-center"><CopyAll text={l.key} label="Copy" />
        <form action={revokeKey}><input type="hidden" name="id" value={l.id} /><button className="text-xs text-fog hover:text-white">Revoke</button></form>
        <form action={deleteKey}><input type="hidden" name="id" value={l.id} /><button className="text-xs text-fog hover:text-white">Delete</button></form></div>
        <form action={reassignKey} className="flex gap-1"><input type="hidden" name="id" value={l.id} /><input name="to" placeholder="reassign to…" className="w-28 bg-black/60 border border-white/10 rounded px-2 py-1 text-xs" /><button className="text-xs text-fog hover:text-white">Go</button></form></td></tr>)}</Table>
    <Pager base={`/admin/keys?q=${encodeURIComponent(term)}&status=${st}`} page={page} pages={Math.ceil(n / 25)} /></>);
}
