import type { Metadata } from "next";
import { getSolicitudesAdmin } from "@/lib/admin/beneficios-actions";
import { BeneficiosClient } from "./BeneficiosClient";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Beneficios | Panel admin Prisma" };

export default async function AdminBeneficiosPage() {
  await requireAdmin();
  const solicitudes = await getSolicitudesAdmin();
  return <BeneficiosClient inicial={solicitudes} />;
}
