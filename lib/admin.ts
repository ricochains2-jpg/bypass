import { notFound } from "next/navigation";
import { getUser } from "./auth";
export async function requireAdmin() {
  const u = await getUser();
  if (!u || u.role !== "ADMIN") notFound();
  return u;
}
