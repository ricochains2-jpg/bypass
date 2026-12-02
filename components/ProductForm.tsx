import { saveProduct, deleteProduct } from "@/app/admin/actions";
import { inp } from "./ui";
type P = { id: string; name: string; description: string; priceCents: number; discountPct: number; stock: number | null; categoryId: string; deliveryType: string; active: boolean; featured: boolean; requiresLicense: boolean } | null;
export default function ProductForm({ p, cats }: { p: P; cats: { id: string; name: string }[] }) {
  return (<div className="space-y-3"><form action={saveProduct} encType="multipart/form-data" className="grid sm:grid-cols-2 gap-3 text-xs text-fog">
    {p && <input type="hidden" name="id" value={p.id} />}
    <label>Name<input name="name" required defaultValue={p?.name} className={inp} /></label>
    <label>Category<select name="categoryId" defaultValue={p?.categoryId} className={inp}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label className="sm:col-span-2">Description<textarea name="description" required defaultValue={p?.description} rows={3} className={inp} /></label>
    <label>Price (USD)<input name="price" type="number" step="0.01" min="0" required defaultValue={p ? p.priceCents / 100 : ""} className={inp} /></label>
    <label>Discount %<input name="discountPct" type="number" min="0" max="90" defaultValue={p?.discountPct ?? 0} className={inp} /></label>
    <label>Stock (blank = unlimited)<input name="stock" type="number" min="0" defaultValue={p?.stock ?? ""} className={inp} /></label>
    <label>Delivery<select name="deliveryType" defaultValue={p?.deliveryType ?? "LICENSE"} className={inp}><option>LICENSE</option><option>MANUAL</option><option>DOWNLOAD</option></select></label>
    <label className="sm:col-span-2">Image (PNG/JPG/WEBP, 2 MB)<input name="image" type="file" accept="image/png,image/jpeg,image/webp" className={inp} /></label>
    <div className="sm:col-span-2 flex gap-5 text-white"><label><input type="checkbox" name="active" defaultChecked={p?.active ?? true} /> Active</label><label><input type="checkbox" name="featured" defaultChecked={p?.featured} /> Featured</label><label><input type="checkbox" name="requiresLicense" defaultChecked={p?.requiresLicense ?? true} /> Needs license</label></div>
    <button className="btn btn-w sm:col-span-2">{p ? "Save changes" : "Create product"}</button></form>
    {p && <form action={deleteProduct}><input type="hidden" name="id" value={p.id} /><button className="text-xs text-fog hover:text-white">Delete product</button></form>}</div>);
}
