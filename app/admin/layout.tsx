import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
const live = [["Overview", "/admin"], ["Products", "/admin/products"], ["Categories", "/admin/categories"], ["Customers", "/admin/customers"], ["Key Management", "/admin/keys"], ["Orders", "/admin/orders"], ["Stripe", "/admin/stripe"], ["Discord", "/admin/discord"], ["Website Editor", "/admin/editor"], ["System Logs", "/admin/logs"]];
const soon = ["Tickets", "Delivery", "Settings"];
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // non-admins get a 404
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 grid md:grid-cols-[210px_1fr] gap-6">
      <aside className="glass p-5 h-fit flex md:flex-col gap-3 overflow-x-auto text-sm whitespace-nowrap">
        {live.map(([n, h]) => <Link key={h} href={h} className="text-fog hover:text-white transition">{n}</Link>)}
        {soon.map((n) => <span key={n} className="text-white/25">{n} · soon</span>)}
        <Link href="/dashboard" className="md:mt-3 text-white">← My dashboard</Link>
      </aside>
      <section className="min-w-0 space-y-6">{children}</section>
    </div>);
}
