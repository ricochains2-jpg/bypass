import Link from "next/link";
import { getUser } from "@/lib/auth";
const links = [["Home", "/"], ["Products", "/products"], ["Categories", "/#categories"], ["Support", "/support"]];
export default async function Nav() {
  const u = await getUser();
  return (
    <header className="sticky top-0 z-40 glass !rounded-none border-x-0 border-t-0">
      <nav className="mx-auto max-w-6xl flex items-center justify-between px-5 h-16">
        <Link href="/" className="font-black tracking-[.25em]">BYP</Link>
        <div className="flex items-center gap-6 text-sm text-fog">
          {links.map(([n, h]) => <Link key={h} href={h} className="hover:text-white transition">{n}</Link>)}
          {u ? <Link href="/dashboard" className="btn btn-o !py-1.5">Dashboard</Link> : <Link href="/login" className="btn btn-o !py-1.5">Login</Link>}
        </div>
      </nav>
    </header>
  );
}
