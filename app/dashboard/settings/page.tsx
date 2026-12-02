import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { AccountForms } from "@/components/Client";
import { Table, fmt } from "@/components/ui";
export default async function Settings() {
  const s = (await getSession())!;
  const sessions = await db.session.findMany({ where: { userId: s.userId, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  return (<div className="space-y-6"><h1 className="text-2xl font-black">Settings</h1>
    <p className="text-fog text-sm">Email: <span className="text-white">{s.user.email}</span> · {s.user.emailVerified ? "verified" : "not verified"}</p>
    <AccountForms username={s.user.username} />
    <h2 className="font-bold">Active sessions</h2>
    <Table head={["Signed in", "IP", "Device"]}>{sessions.map((x) => <tr key={x.id}><td>{fmt(x.createdAt)}{x.id === s.id && " (this one)"}</td><td>{x.ip ?? "—"}</td><td className="max-w-xs truncate">{x.userAgent ?? "—"}</td></tr>)}</Table></div>);
}
