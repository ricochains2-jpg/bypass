import { readFile } from "fs/promises";
import path from "path";
import { uploadDir } from "@/lib/upload";
export async function GET(_: Request, { params }: { params: { name: string } }) {
  if (!/^[a-f0-9]{24}\.(png|jpg|webp)$/.test(params.name)) return new Response("Not found", { status: 404 });
  try {
    const b = await readFile(path.join(uploadDir(), params.name));
    const t = params.name.endsWith("png") ? "image/png" : params.name.endsWith("jpg") ? "image/jpeg" : "image/webp";
    return new Response(b, { headers: { "Content-Type": t, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
