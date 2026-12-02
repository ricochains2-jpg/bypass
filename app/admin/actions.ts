"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { audit } from "@/lib/auth";
import { expiryFor, newKey } from "@/lib/keys";
import { saveImage } from "@/lib/upload";
import { setSite } from "@/lib/settings";
import { randomBytes } from "crypto";

const back = (p: string, q: Record<string, string>) => redirect(p + "?" + new URLSearchParams(q));
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveCategory(f: FormData) {
  const a = await requireAdmin(); const name = s(f, "name");
  if (!name || name.length > 40) back("/admin/categories", { err: "Name required (max 40)" });
  const ok = await db.category.create({ data: { name, slug: slug(name) } }).then(() => true, () => false);
  if (!ok) back("/admin/categories", { err: "Category already exists" });
  await audit("category.create", a.id, { name }); revalidatePath("/", "layout");
  back("/admin/categories", { ok: "Category added" });
}
export async function deleteCategory(f: FormData) {
  const a = await requireAdmin(); const id = s(f, "id");
  if (await db.product.count({ where: { categoryId: id } })) back("/admin/categories", { err: "Category still has products" });
  await db.category.delete({ where: { id } }); await audit("category.delete", a.id, { id });
  revalidatePath("/", "layout"); back("/admin/categories", { ok: "Deleted" });
}

const P = z.object({
  name: z.string().min(1).max(80), description: z.string().min(1).max(2000), price: z.coerce.number().min(0).max(100000),
  discountPct: z.coerce.number().int().min(0).max(90), stock: z.string().optional(), categoryId: z.string().min(1),
  deliveryType: z.enum(["LICENSE", "MANUAL", "DOWNLOAD"]),
});
export async function saveProduct(f: FormData) {
  const a = await requireAdmin(); const id = s(f, "id");
  const p = P.safeParse(Object.fromEntries(f));
  if (!p.success) back("/admin/products", { err: p.error.issues[0].path + ": " + p.error.issues[0].message });
  const d = p.data!; let img: string | null = null;
  try { img = await saveImage(f.get("image") as File | null); } catch (e) { back("/admin/products", { err: (e as Error).message }); }
  const data = { name: d.name, description: d.description, priceCents: Math.round(d.price * 100), discountPct: d.discountPct,
    stock: d.stock ? parseInt(d.stock) : null, categoryId: d.categoryId, deliveryType: d.deliveryType,
    active: f.has("active"), featured: f.has("featured"), requiresLicense: f.has("requiresLicense"), ...(img ? { imageUrl: img } : {}) };
  const ok = await (id ? db.product.update({ where: { id }, data }) : db.product.create({ data: { ...data, slug: slug(d.name) + "-" + randomBytes(2).toString("hex") } })).then(() => true, () => false);
  if (!ok) back("/admin/products", { err: "Could not save product" });
  await audit(id ? "product.update" : "product.create", a.id, { name: d.name });
  revalidatePath("/", "layout"); back("/admin/products", { ok: "Saved" });
}
export async function deleteProduct(f: FormData) {
  const a = await requireAdmin(); const id = s(f, "id");
  if ((await db.order.count({ where: { productId: id } })) + (await db.license.count({ where: { productId: id } })))
    back("/admin/products", { err: "Product has orders or keys — disable it instead" });
  await db.product.delete({ where: { id } }); await audit("product.delete", a.id, { id });
  revalidatePath("/", "layout"); back("/admin/products", { ok: "Deleted" });
}

const G = z.object({ productId: z.string().min(1), count: z.coerce.number().int().min(1).max(500), duration: z.string(),
  customDays: z.coerce.number().int().min(1).max(36500).optional().or(z.literal("").transform(() => undefined)), limit: z.coerce.number().int().min(1).max(1000) });
export async function generateKeys(f: FormData) {
  const a = await requireAdmin(); const mine = f.get("mine") === "1";
  const p = G.safeParse(Object.fromEntries(f));
  if (!p.success) back("/admin/keys", { err: "Check the form: " + p.error.issues[0].path });
  const d = p.data!;
  if (d.duration === "custom" && !d.customDays) back("/admin/keys", { err: "Enter custom days" });
  let userId: string | null = mine ? a.id : null; const to = s(f, "assignTo");
  if (!mine && to) {
    const u = await db.user.findFirst({ where: { OR: [{ username: { equals: to, mode: "insensitive" } }, { email: to.toLowerCase() }] } });
    if (!u) back("/admin/keys", { err: "No customer matches that username/email" });
    userId = u!.id;
  }
  const count = mine ? Math.min(d.count, 50) : d.count, batch = randomBytes(6).toString("hex");
  const expiresAt = expiryFor(d.duration, d.customDays ?? 0, s(f, "expires"));
  await db.license.createMany({ skipDuplicates: true, data: Array.from({ length: count }, () => ({
    key: newKey(), productId: d.productId, userId, type: mine ? "ADMIN_GENERATED" as const : "MANUAL" as const,
    status: userId ? "ACTIVE" as const : "UNASSIGNED" as const, activationLimit: d.limit, expiresAt, notes: s(f, "notes") || null, batch, createdById: a.id })) });
  await audit(mine ? "license.generate_self" : "license.generate", a.id, { count, productId: d.productId, batch });
  revalidatePath("/admin/keys"); back("/admin/keys", { batch });
}
export async function revokeKey(f: FormData) {
  const a = await requireAdmin(); const id = s(f, "id");
  await db.license.update({ where: { id }, data: { status: "REVOKED" } }); await audit("license.revoke", a.id, { id });
  revalidatePath("/admin/keys"); back("/admin/keys", { ok: "Revoked" });
}
export async function deleteKey(f: FormData) {
  const a = await requireAdmin(); const id = s(f, "id");
  const l = await db.license.findUnique({ where: { id } });
  if (l?.orderId) back("/admin/keys", { err: "Keys tied to an order can only be revoked" });
  await db.license.delete({ where: { id } }); await audit("license.delete", a.id, { id });
  revalidatePath("/admin/keys"); back("/admin/keys", { ok: "Deleted" });
}
export async function reassignKey(f: FormData) {
  const a = await requireAdmin(); const id = s(f, "id"), to = s(f, "to"); let userId: string | null = null;
  if (to) {
    const u = await db.user.findFirst({ where: { OR: [{ username: { equals: to, mode: "insensitive" } }, { email: to.toLowerCase() }] } });
    if (!u) back("/admin/keys", { err: "No such customer" }); userId = u!.id;
  }
  await db.license.update({ where: { id }, data: { userId, status: userId ? "ACTIVE" : "UNASSIGNED" } });
  await audit("license.reassign", a.id, { id, to: userId }); revalidatePath("/admin/keys"); back("/admin/keys", { ok: "Reassigned" });
}
export async function setDisabled(f: FormData) {
  const a = await requireAdmin(); const id = s(f, "id"), disabled = f.get("disabled") === "1";
  if (id === a.id) back("/admin/customers/" + id, { err: "You cannot disable yourself" });
  await db.user.update({ where: { id }, data: { disabled } });
  if (disabled) await db.session.deleteMany({ where: { userId: id } });
  await audit(disabled ? "user.disable" : "user.enable", a.id, { id }); back("/admin/customers/" + id, { ok: "Updated" });
}
export async function saveEditor(f: FormData) {
  const a = await requireAdmin();
  await setSite(Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string").map(([k, v]) => [k, String(v).slice(0, 3000)])));
  await audit("settings.site", a.id); revalidatePath("/", "layout"); back("/admin/editor", { ok: "Published to storefront" });
}
