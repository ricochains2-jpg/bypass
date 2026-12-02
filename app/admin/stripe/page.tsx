import { db } from "@/lib/db";
import { getC, has } from "@/lib/config";
import { saveStripe, testStripe } from "../integrations";
import { Banner, Table, inp } from "@/components/ui";
export default async function Page({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const [mode, cur, conn, lastWh, evs] = await Promise.all([getC("stripe.mode"), getC("stripe.currency"), getC("stripe.connected"), getC("stripe.lastWebhook"),
    db.paymentEvent.findMany({ orderBy: { createdAt: "desc" }, take: 25 })]);
  const saved = Object.fromEntries(await Promise.all(["test", "live"].flatMap((m) => ["pk", "sk", "whsec"].map(async (k) => [`${m}.${k}`, await has(`stripe.${m}.${k}`)]))));
  const base = process.env.APP_URL || "https://bypservices.xyz";
  return (<><h1 className="text-2xl font-black">Stripe Settings</h1><Banner err={q.err} ok={q.ok} />
    <div className="glass p-5 text-sm grid sm:grid-cols-3 gap-3"><span>Connection: <b>{conn === "1" ? "Connected" : "Not verified"}</b></span><span>Mode: <b className="uppercase">{mode ?? "test"}</b></span><span>Last webhook: <b>{lastWh ? new Date(lastWh).toLocaleString("en-GB") : "none yet"}</b></span>
      <span className="sm:col-span-3 text-fog">Webhook endpoint to add in Stripe: <code className="text-white">{base}/api/stripe/webhook</code> — events: checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired, payment_intent.payment_failed, charge.refunded</span></div>
    <form action={saveStripe} className="glass p-5 space-y-4 text-xs text-fog">
      {(["test", "live"] as const).map((m) => <div key={m} className="grid sm:grid-cols-3 gap-3"><p className="sm:col-span-3 font-bold text-white uppercase">{m} keys</p>
        <label>Publishable key<input name={m + "_pk"} className={inp} autoComplete="off" /></label>
        <label>Secret key {saved[`${m}.sk`] && <b className="text-white">· saved</b>}<input name={m + "_sk"} type="password" placeholder={saved[`${m}.sk`] ? "leave blank to keep" : ""} className={inp} autoComplete="off" /></label>
        <label>Webhook secret {saved[`${m}.whsec`] && <b className="text-white">· saved</b>}<input name={m + "_wh"} type="password" placeholder={saved[`${m}.whsec`] ? "leave blank to keep" : ""} className={inp} autoComplete="off" /></label></div>)}
      <div className="grid sm:grid-cols-3 gap-3"><label>Active mode<select name="mode" defaultValue={mode ?? "test"} className={inp}><option value="test">Test</option><option value="live">Live</option></select></label>
        <label>Currency<input name="currency" defaultValue={cur ?? "usd"} maxLength={3} className={inp} /></label>
        <label>Type ENABLE LIVE to switch to live<input name="confirm" autoComplete="off" className={inp} /></label></div>
      <button className="btn btn-w">Save configuration</button></form>
    <form action={testStripe}><button className="btn btn-o">Test connection</button></form>
    <h2 className="font-bold">Recent payment activity</h2>
    <Table head={["Time", "Event", "Order", "Amount", "Result"]}>{evs.map((e) => <tr key={e.id}><td className="whitespace-nowrap">{e.createdAt.toLocaleString("en-GB")}</td><td className="text-xs">{e.type}</td><td className="font-mono text-xs">{e.orderId?.slice(-8) ?? "—"}</td><td>{e.amountCents != null ? (e.amountCents / 100).toFixed(2) : "—"}</td><td>{e.status}</td></tr>)}</Table></>);
}
