import { mkdir, writeFile } from "fs/promises";
import { randomBytes } from "crypto";
import path from "path";
export const uploadDir = () => path.resolve(process.env.UPLOAD_DIR || "./uploads");
// Validates by magic bytes, never by the client's filename or MIME type.
export async function saveImage(f: File | null) {
  if (!f || f.size === 0) return null;
  if (f.size > 2_000_000) throw new Error("Image must be under 2 MB");
  const b = Buffer.from(await f.arrayBuffer());
  let ext = "";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ext = "png";
  else if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ext = "jpg";
  else if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") ext = "webp";
  else throw new Error("Only PNG, JPG or WEBP images");
  await mkdir(uploadDir(), { recursive: true });
  const name = randomBytes(12).toString("hex") + "." + ext;
  await writeFile(path.join(uploadDir(), name), b);
  return "/uploads/" + name;
}
