import type { Metadata } from "next";
import { getRecursosAdmin } from "@/lib/admin/biblioteca-actions";
import { requireAdmin } from "@/lib/admin/guard";
import { RecursosClient } from "./RecursosClient";

export const metadata: Metadata = { title: "Recursos | Panel admin Prisma" };

export default async function AdminRecursosPage() {
  await requireAdmin();
  const { items, falta, error } = await getRecursosAdmin();
  return <RecursosClient items={items} falta={falta} error={error} />;
}
