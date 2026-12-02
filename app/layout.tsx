import "./globals.css";
import type { Metadata } from "next";
import Intro from "@/components/Intro";
import Nav from "@/components/Nav";
import { getSite } from "@/lib/settings";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "BYP Services", description: "BYP Services — digital products, licenses and tools." };
export default async function Root({ children }: { children: React.ReactNode }) {
  const s = await getSite();
  return (<html lang="en"><body><div className="bgglow" /><Intro />
    {s.announcement && <div className="text-center text-xs py-2 bg-white text-black font-semibold">{s.announcement}</div>}
    <Nav />{children}<footer className="text-center text-xs text-fog py-10">{s.footer}</footer></body></html>);
}
