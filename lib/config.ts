import { db } from "./db";
import { dec, enc } from "./crypto";
// Server-only key/value config. Secrets are AES-256-GCM encrypted at rest and never sent to the client.
export async function getC(key: string) { const r = await db.setting.findUnique({ where: { key } }); return r ? (r.encrypted ? dec(r.value) : r.value) : null; }
export async function setC(key: string, val: string, secret = false) { const value = secret ? enc(val) : val; await db.setting.upsert({ where: { key }, update: { value, encrypted: secret }, create: { key, value, encrypted: secret } }); }
export const has = async (key: string) => !!(await db.setting.findUnique({ where: { key } }));
