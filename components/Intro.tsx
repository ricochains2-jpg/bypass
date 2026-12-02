"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
export default function Intro() {
  const [show, setShow] = useState(false);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (sessionStorage.getItem("byp-intro")) return;
    setShow(true);
    sessionStorage.setItem("byp-intro", "1");
    const t = setInterval(() => setP((v) => Math.min(100, v + 4)), 60);
    const d = setTimeout(() => setShow(false), 2000);
    return () => { clearInterval(t); clearTimeout(d); };
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.div exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="fixed inset-0 z-50 grid place-items-center bg-black overflow-hidden">
          <div className="streak top-1/3" />
          <div className="streak top-2/3" style={{ animationDelay: "1s" }} />
          <div className="text-center">
            <motion.h1 initial={{ opacity: 0, letterSpacing: ".6em" }} animate={{ opacity: 1, letterSpacing: ".3em" }} transition={{ duration: 1.2 }}
              className="text-2xl md:text-4xl font-bold" style={{ textShadow: "0 0 24px rgba(255,255,255,.6)" }}>
              WELCOME TO BYP SERVICES
            </motion.h1>
            <div className="mt-8 mx-auto h-px w-64 bg-white/15"><div className="h-px bg-white" style={{ width: `${p}%` }} /></div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
