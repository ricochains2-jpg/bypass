"use client";
import { useState } from "react";
export default function CopyAll({ text, label = "Copy all" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" onClick={() => { navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1200); }} className="btn btn-o !py-1 !px-3 text-xs">{ok ? "Copied" : label}</button>;
}
