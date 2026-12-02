import { getC, setC } from "./config";
import { audit } from "./auth";
// Calls the bot's API. Never throws: the website must keep working when the bot is offline.
export async function discordCall(path: string, body: object) {
  const url = await getC("discord.apiUrl"), sec = await getC("discord.apiSecret");
  if (!url || !sec) return { ok: false as const, error: "Discord bot not configured" };
  try {
    const r = await fetch(url.replace(/\/$/, "") + path, { method: "POST", headers: { Authorization: `Bearer ${sec}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    await setC("discord.lastOk", new Date().toISOString());
    return { ok: true as const };
  } catch (e) {
    const error = String((e as Error).message).slice(0, 150);
    await audit("discord.error", undefined, { path, error }).catch(() => {});
    return { ok: false as const, error };
  }
}
export const notifyStaff = (event: string, data: object) => discordCall("/events", { event, data });
