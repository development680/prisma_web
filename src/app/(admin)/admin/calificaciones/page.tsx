import type { Metadata } from "next";
import { getEntregasAdmin } from "@/lib/admin/actividades-actions";
import { requireAdmin } from "@/lib/admin/guard";
import { CalificacionesClient } from "./CalificacionesClient";

export const metadata: Metadata = { title: "Calificaciones | Panel admin Prisma" };

export default async function AdminCalificacionesPage() {
  await requireAdmin();
  const datos = await getEntregasAdmin();
  return <CalificacionesClient {...datos} />;
}
