import type { Metadata } from "next";
import { getCertificadosAdmin } from "@/lib/admin/actividades-actions";
import { requireAdmin } from "@/lib/admin/guard";
import { CertificadosClient } from "./CertificadosClient";

export const metadata: Metadata = { title: "Certificados | Panel admin Prisma" };

export default async function AdminCertificadosPage() {
  await requireAdmin();
  const datos = await getCertificadosAdmin();
  return <CertificadosClient {...datos} />;
}
