export const Stat = ({ l, v }: { l: string; v: number | string }) => (<div className="glass glow p-5"><p className="text-xs text-fog">{l}</p><p className="text-3xl font-black mt-1">{v}</p></div>);
export const Empty = ({ t }: { t: string }) => <div className="glass p-10 text-center text-fog">{t}</div>;
export const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-GB") : "Never");
export const money = (c: number, cur: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: cur.toUpperCase() }).format(c / 100);
export const Table = ({ head, children }: { head: string[]; children: React.ReactNode }) => (
  <div className="glass overflow-x-auto"><table className="w-full text-sm"><thead className="text-fog text-left"><tr>{head.map((h) => <th key={h} className="p-4 font-medium">{h}</th>)}</tr></thead><tbody className="[&_td]:p-4 [&_tr]:border-t [&_tr]:border-white/10">{children}</tbody></table></div>);
export const inp = "mt-1 w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2.5 text-white outline-none focus:border-white/50 transition";
export const Banner = ({ err, ok }: { err?: string; ok?: string }) => (err || ok) ? <p className="glass px-4 py-3 text-sm">{err ?? ok}</p> : null;
export const price = (c: number, d: number) => (c * (100 - d)) / 100;
import Link from "next/link";
export function Pager({ base, page, pages }: { base: string; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (p: number) => `${base}${base.includes("?") ? "&" : "?"}page=${p}`;
  return (<div className="flex gap-3 items-center text-sm">{page > 1 && <Link className="btn btn-o !py-1" href={href(page - 1)}>Prev</Link>}<span className="text-fog">Page {page} / {pages}</span>{page < pages && <Link className="btn btn-o !py-1" href={href(page + 1)}>Next</Link>}</div>);
}
