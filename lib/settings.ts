import { db } from "./db";
export const DEFAULTS = {
  siteName: "BYP Services", headline: "Premium tools. Instant delivery.",
  description: "Digital products, software and licenses with verified payments and automatic key delivery.",
  announcement: "", footer: "© BYP Services. All rights reserved.",
  support: "Open a ticket from your dashboard and our staff will help you.",
  faq: "How do I receive my key?|After payment is confirmed, open a delivery ticket and your key is delivered.\nWhich payments are accepted?|Card payments through Stripe.",
};
export type Site = typeof DEFAULTS;
export async function getSite(): Promise<Site> {
  const rows = await db.setting.findMany({ where: { key: { startsWith: "site." } } });
  const m: Record<string, string> = { ...DEFAULTS };
  for (const r of rows) m[r.key.slice(5)] = r.value;
  return m as Site;
}
export async function setSite(e: Partial<Site>) {
  for (const [k, v] of Object.entries(e)) if (k in DEFAULTS)
    await db.setting.upsert({ where: { key: "site." + k }, update: { value: String(v) }, create: { key: "site." + k, value: String(v) } });
}
