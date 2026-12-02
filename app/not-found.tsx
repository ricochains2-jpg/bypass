import Link from "next/link";
export default function NotFound() { return <main className="min-h-[70vh] grid place-items-center text-center"><div><p className="text-6xl font-black">404</p><p className="text-fog mt-2">Nothing here.</p><Link href="/" className="btn btn-o mt-6">Home</Link></div></main>; }
