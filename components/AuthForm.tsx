"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
type F = { name: string; label: string; type?: string };
export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const r = useRouter();
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [show, setShow] = useState(false); const [done, setDone] = useState(false);
  const fields: F[] = mode === "login"
    ? [{ name: "identifier", label: "Username or email" }, { name: "password", label: "Password", type: "password" }]
    : [{ name: "username", label: "Username" }, { name: "email", label: "Email", type: "email" }, { name: "password", label: "Password", type: "password" }, { name: "confirm", label: "Confirm password", type: "password" }];
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const fd = Object.fromEntries(new FormData(e.currentTarget));
    const body = { ...fd, remember: fd.remember === "on" };
    const res = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setErr(j.error ?? "Something went wrong"); setBusy(false); return; }
    setDone(true); setTimeout(() => { r.push("/dashboard"); r.refresh(); }, 700);
  }
  return (
    <main className="min-h-[80vh] grid place-items-center px-5"><div className="w-full max-w-sm">
      <img src="/logo.png" alt="" className="mx-auto w-28 rounded-lg mb-6" />
      <motion.div animate={done ? { opacity: 0, scale: .96 } : {}} className="glass p-7">
        <h1 className="text-lg font-bold mb-5">{mode === "login" ? "Sign in" : "Create account"}</h1>
        <form onSubmit={submit}>
          {fields.map((f) => (
            <label key={f.name} className="block text-xs text-fog mb-4">{f.label}
              <div className="relative">
                <input name={f.name} required type={f.type === "password" && show ? "text" : f.type ?? "text"} autoComplete={f.type === "password" ? (mode === "login" ? "current-password" : "new-password") : "on"}
                  className="mt-1 w-full rounded-xl bg-black/60 border border-white/10 px-4 py-3 text-white outline-none focus:border-white/50 transition" />
                {f.name === "password" && <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-fog hover:text-white">{show ? "Hide" : "Show"}</button>}
              </div>
            </label>))}
          {mode === "login" && <div className="flex justify-between text-xs text-fog mb-4"><label><input type="checkbox" name="remember" className="mr-2" />Remember me</label><span className="opacity-60">Forgot password (soon)</span></div>}
          <AnimatePresence>{err && <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-4 text-sm border border-white/20 rounded-lg px-3 py-2">{err}</motion.p>}</AnimatePresence>
          <button disabled={busy} className="btn btn-w w-full disabled:opacity-60">{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
        </form>
      </motion.div>
      <p className="text-center text-sm text-fog mt-5">{mode === "login" ? <>No account? <Link href="/register" className="text-white">Sign up</Link></> : <>Have an account? <Link href="/login" className="text-white">Sign in</Link></>}</p>
    </div></main>);
}
