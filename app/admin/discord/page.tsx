import { db } from "@/lib/db";
import { getC, has } from "@/lib/config";
import { saveDiscord, testDiscord } from "../integrations";
import SecretField from "@/components/SecretField";
import { Banner, Table, inp } from "@/components/ui";
export default async function Page({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const [guild, url, conn, lastOk, outS, inS, logs, errs] = await Promise.all([getC("discord.guildId"), getC("discord.apiUrl"), getC("discord.connected"), getC("discord.lastOk"), has("discord.apiSecret"), has("discord.inboundSecret"),
    db.deliveryLog.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { order: true } }), db.auditLog.findMany({ where: { action: { startsWith: "discord." }, NOT: { action: { in: ["discord.config", "discord.test"] } } }, orderBy: { createdAt: "desc" }, take: 15 })]);
  const lastSync = logs.find((l) => l.channel === "discord")?.createdAt;
  return (<><h1 className="text-2xl font-black">Discord Integration</h1><Banner err={q.err} ok={q.ok} />
    <div className="glass p-5 text-sm grid sm:grid-cols-3 gap-3"><span>Bot: <b>{conn === "1" ? "● Online" : "○ Offline / untested"}</b></span><span>Last connection: <b>{lastOk ? new Date(lastOk).toLocaleString("en-GB") : "never"}</b></span><span>Last sync: <b>{lastSync ? lastSync.toLocaleString("en-GB") : "never"}</b></span></div>
    <form action={saveDiscord} className="glass p-5 grid sm:grid-cols-2 gap-4 text-xs text-fog">
      <label>Discord server ID<input name="guildId" defaultValue={guild ?? ""} className={inp} /></label><label>Bot API URL<input name="apiUrl" defaultValue={url ?? ""} placeholder="https://bot.example.com" className={inp} /></label>
      <SecretField name="apiSecret" label="Website → bot secret" saved={outS} /><SecretField name="inboundSecret" label="Bot → website secret" saved={inS} />
      <p className="sm:col-span-2">Give the bot-side developer both secrets and read docs/API.md in the project. Secrets are encrypted at rest and never reach the browser after saving.</p>
      <button className="btn btn-w sm:col-span-2">Save settings</button></form>
    <form action={testDiscord}><button className="btn btn-o">Test connection</button></form>
    <h2 className="font-bold">Recent delivery logs</h2><Table head={["Time", "Order", "Channel", "Result", "Detail"]}>{logs.map((l) => <tr key={l.id}><td className="whitespace-nowrap">{l.createdAt.toLocaleString("en-GB")}</td><td className="font-mono text-xs">{l.order.invoiceRef ?? l.orderId.slice(-8)}</td><td>{l.channel}</td><td>{l.ok ? "OK" : "FAILED"}</td><td className="text-xs">{l.detail}</td></tr>)}</Table>
    <h2 className="font-bold">Error log</h2><Table head={["Time", "Event", "Detail"]}>{errs.map((e) => <tr key={e.id}><td className="whitespace-nowrap">{e.createdAt.toLocaleString("en-GB")}</td><td>{e.action}</td><td className="font-mono text-xs">{JSON.stringify(e.meta ?? {})}</td></tr>)}</Table></>);
}
