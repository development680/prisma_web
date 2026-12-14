import type { Metadata } from "next";
import { getComprasAdmin } from "@/lib/admin/compras-actions";
import { requireAdmin } from "@/lib/admin/guard";
import { ComprasClient } from "./ComprasClient";

export const metadata: Metadata = { title: "Compras | Panel admin Prisma" };

export default async function AdminComprasPage() {
  await requireAdmin();
  const compras = await getComprasAdmin();
  return <ComprasClient inicial={compras} />;
}
