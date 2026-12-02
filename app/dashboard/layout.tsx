import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { LogoutButton } from "@/components/Client";
const items = [["Overview", "/dashboard"], ["Orders", "/dashboard/orders"], ["Licenses", "/dashboard/licenses"], ["Support Tickets", "/dashboard/tickets"], ["Settings", "/dashboard/settings"]];
export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const u = await getUser();
  if (!u) redirect("/login");
  return (
    <div className="mx-auto max-w-6xl px-5 py-8 grid md:grid-cols-[220px_1fr] gap-6">
      <aside className="glass p-5 h-fit flex md:flex-col gap-4 overflow-x-auto text-sm whitespace-nowrap">
        <p className="font-bold md:mb-2">{u.username}</p>
        {items.map(([n, h]) => <Link key={h} href={h} className="text-fog hover:text-white transition">{n}</Link>)}
        {u.role === "ADMIN" && <Link href="/admin" className="text-white">Admin panel</Link>}
        <LogoutButton />
      </aside>
      <section>{children}</section>
    </div>);
}
