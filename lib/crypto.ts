import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
const k = () => { const h = process.env.SETTINGS_ENCRYPTION_KEY || ""; if (!/^[0-9a-f]{64}$/i.test(h)) throw new Error("SETTINGS_ENCRYPTION_KEY must be 64 hex chars"); return Buffer.from(h, "hex"); };
export function enc(t: string) { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", k(), iv); const ct = Buffer.concat([c.update(t, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64"); }
export function dec(s: string) { const b = Buffer.from(s, "base64"), d = createDecipheriv("aes-256-gcm", k(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); }
