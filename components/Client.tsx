"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function CopyButton({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  return <button onClick={() => { navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1200); }} className="btn btn-o !py-1 !px-3 text-xs">{ok ? "Copied" : "Copy"}</button>;
}
export function LogoutButton() {
  const r = useRouter();
  return <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); r.push("/"); r.refresh(); }} className="text-left text-fog hover:text-white transition">Logout</button>;
}
export function AccountForms({ username }: { username: string }) {
  const r = useRouter(); const [msg, setMsg] = useState("");
  async function send(e: React.FormEvent<HTMLFormElement>, body: object, after?: () => void) {
    e.preventDefault(); setMsg("");
    const res = await fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return setMsg(j.error ?? "Failed");
    setMsg("Saved"); after?.();
  }
  const inp = "mt-1 w-full rounded-xl bg-black/60 border border-white/10 px-4 py-3 outline-none focus:border-white/50";
  return (<div className="grid md:grid-cols-2 gap-5">
    <form className="glass p-6" onSubmit={(e) => send(e, { action: "username", username: (e.currentTarget.elements.namedItem("u") as HTMLInputElement).value }, () => r.refresh())}>
      <h3 className="font-bold mb-4">Change username</h3><label className="text-xs text-fog">Username<input name="u" defaultValue={username} className={inp} /></label>
      <button className="btn btn-w mt-4">Save</button></form>
    <form className="glass p-6" onSubmit={(e) => { const f = e.currentTarget.elements; send(e, { action: "password", current: (f.namedItem("c") as HTMLInputElement).value, next: (f.namedItem("n") as HTMLInputElement).value }, () => setTimeout(() => { r.push("/login"); r.refresh(); }, 800)); }}>
      <h3 className="font-bold mb-4">Change password</h3>
      <label className="text-xs text-fog block mb-3">Current<input name="c" type="password" className={inp} /></label>
      <label className="text-xs text-fog block">New (10+ chars)<input name="n" type="password" className={inp} /></label>
      <button className="btn btn-w mt-4">Update</button></form>
    {msg && <p className="text-sm md:col-span-2">{msg}</p>}</div>);
}
