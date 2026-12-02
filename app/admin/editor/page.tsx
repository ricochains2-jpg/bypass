import { getSite } from "@/lib/settings";
import { saveEditor } from "../actions";
import { Banner, inp } from "@/components/ui";
const F: [string, string, boolean][] = [["siteName", "Website name", false], ["headline", "Homepage headline", false], ["description", "Homepage description", true], ["announcement", "Announcement banner (blank = hidden)", false], ["support", "Support information", true], ["faq", "FAQ — one per line as Question|Answer", true], ["footer", "Footer text", false]];
export default async function Page({ searchParams: q }: { searchParams: Record<string, string | undefined> }) {
  const site = await getSite() as Record<string, string>;
  return (<><h1 className="text-2xl font-black">Website Editor</h1><Banner err={q.err} ok={q.ok} />
    <form action={saveEditor} className="glass p-5 space-y-4 text-xs text-fog">{F.map(([k, l, big]) => <label key={k} className="block">{l}{big ? <textarea name={k} defaultValue={site[k]} rows={k === "faq" ? 6 : 3} className={inp} /> : <input name={k} defaultValue={site[k]} className={inp} />}</label>)}
      <button className="btn btn-w">Publish changes</button></form></>);
}
