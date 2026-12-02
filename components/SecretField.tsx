"use client";
import { useState } from "react";
export default function SecretField({ name, label, saved }: { name: string; label: string; saved: boolean }) {
  const [v, setV] = useState("");
  const gen = () => setV([...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join(""));
  return (<label className="block text-xs text-fog">{label} {saved && <span className="text-white">· saved</span>}
    <div className="flex gap-2"><input name={name} value={v} onChange={(e) => setV(e.target.value)} placeholder={saved ? "leave blank to keep current" : ""} autoComplete="off" className="mt-1 w-full rounded-xl bg-black/60 border border-white/10 px-3 py-2.5 text-white outline-none focus:border-white/50 font-mono" />
      <button type="button" onClick={gen} className="btn btn-o !py-1 text-xs mt-1">Generate</button></div></label>);
}
