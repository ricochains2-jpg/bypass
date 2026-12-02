"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/auth";
import { getC, has, setC } from "@/lib/config";
import { stripeCtx } from "@/lib/stripe";
import { deliverOrder } from "@/lib/delivery";
const back = (p: string, q: Record<string, string>): never => redirect(p + "?" + new URLSearchParams(q));
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveStripe(f: FormData) {
  const a = await requireAdmin(); const P = "/admin/stripe";
  const mode = s(f, "mode") === "live" ? "live" : "test", cur = s(f, "currency").toLowerCase() || "usd";
  if (!/^[a-z]{3}$/.test(cur)) back(P, { err: "Currency must be a 3-letter code" });
  for (const m of ["test", "live"] as const) {
    const pk = s(f, m + "_pk"), sk = s(f, m + "_sk"), wh = s(f, m + "_wh");
    if (pk) { if (!pk.startsWith(`pk_${m}_`)) back(P, { err: `Publishable key must start with pk_${m}_` }); await setC(`stripe.${m}.pk`, pk); }
    if (sk) { if (!sk.startsWith(`sk_${m}_`) && !sk.startsWith(`rk_${m}_`)) back(P, { err: `Secret key must start with sk_${m}_` }); await setC(`stripe.${m}.sk`, sk, true); }
    if (wh) { if (!wh.startsWith("whsec_")) back(P, { err: "Webhook secret must start with whsec_" }); await setC(`stripe.${m}.whsec`, wh, true); }
  }
  await setC("stripe.currency", cur);
  const was = (await getC("stripe.mode")) === "live";
  if (mode === "live") {
    if (!(await has("stripe.live.sk"))) back(P, { err: "Save a live secret key before enabling live mode" });
    if (!was && s(f, "confirm") !== "ENABLE LIVE") back(P, { err: 'To enable live payments type "ENABLE LIVE" in the confirmation box' });
    await setC("stripe.liveConfirmed", "1");
  } else await setC("stripe.liveConfirmed", "0");
  if (mode !== (was ? "live" : "test")) await setC("stripe.connected", "0");
  await setC("stripe.mode", mode);
  await audit("stripe.config", a.id, { mode, currency: cur }); // secrets are never logged
  revalidatePath("/admin/stripe"); back(P, { ok: "Saved. Run Test Connection." });
}
export async function testStripe() {
  const a = await requireAdmin(); let ok = false, msg = "";
  try { const { stripe } = await stripeCtx(); await stripe.balance.retrieve(); ok = true; } catch (e) { msg = String((e as Error).message).slice(0, 120); }
  await setC("stripe.connected", ok ? "1" : "0"); await audit("stripe.test", a.id, { ok });
  back("/admin/stripe", ok ? { ok: "Stripe connection works" } : { err: "Connection failed: " + msg });
}
export async function saveDiscord(f: FormData) {
  const a = await requireAdmin(); const P = "/admin/discord"; const url = s(f, "apiUrl");
  if (url) { try { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { back(P, { err: "Bot API URL must be a valid http(s) URL" }); } await setC("discord.apiUrl", url.replace(/\/$/, "")); }
  if (s(f, "guildId")) await setC("discord.guildId", s(f, "guildId"));
  for (const [field, key] of [["apiSecret", "discord.apiSecret"], ["inboundSecret", "discord.inboundSecret"]]) {
    const v = s(f, field); if (!v) continue;
    if (v.length < 24) back(P, { err: "Secrets must be at least 24 characters (use Generate)" });
    await setC(key, v, true);
  }
  await audit("discord.config", a.id); revalidatePath(P); back(P, { ok: "Saved" });
}
export async function testDiscord() {
  const a = await requireAdmin(); const url = await getC("discord.apiUrl"), sec = await getC("discord.apiSecret"); let ok = false, msg = "";
  if (!url || !sec) msg = "Set the API URL and secret first";
  else try { const r = await fetch(url + "/health", { headers: { Authorization: `Bearer ${sec}` }, signal: AbortSignal.timeout(5000) }); ok = r.ok; if (!ok) msg = "HTTP " + r.status; } catch (e) { msg = String((e as Error).message).slice(0, 100); }
  await setC("discord.connected", ok ? "1" : "0"); if (ok) await setC("discord.lastOk", new Date().toISOString());
  await audit("discord.test", a.id, { ok }); back("/admin/discord", ok ? { ok: "Bot responded" } : { err: "Bot unreachable: " + msg });
}
export async function adminDeliver(f: FormData) {
  const a = await requireAdmin(); const id = s(f, "id"); const r = await deliverOrder(id, a.id, "admin");
  await audit("delivery.admin", a.id, { orderId: id, ok: r.ok });
  revalidatePath("/admin/orders"); back("/admin/orders", r.ok ? { ok: "Delivered — key is in the customer's dashboard" } : { err: "Delivery failed: " + r.error });
}
