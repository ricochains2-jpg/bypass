import { randomInt } from "crypto";
const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
export const newKey = () => Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => A[randomInt(A.length)]).join("")).join("-");
const D: Record<string, number> = { "1d": 1, "7d": 7, "30d": 30, "90d": 90, "1y": 365 };
export function expiryFor(duration: string, customDays: number, date?: string) {
  if (date) return new Date(date + "T23:59:59Z");
  if (duration === "life") return null;
  const days = duration === "custom" ? customDays : D[duration];
  return days ? new Date(Date.now() + days * 864e5) : null;
}
export const newInvoice = () => "BYP-" + Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => A[randomInt(A.length)]).join("")).join("-");
