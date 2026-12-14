import type { Metadata } from "next";
import { getRecordatoriosAdmin } from "@/lib/admin/recordatorios-actions";
import { requireAdmin } from "@/lib/admin/guard";
import { RecordatoriosClient } from "./RecordatoriosClient";

export const metadata: Metadata = { title: "Recordatorios | Panel admin Prisma" };

export default async function AdminRecordatoriosPage() {
  await requireAdmin();
  const datos = await getRecordatoriosAdmin();
  return <RecordatoriosClient datos={datos} />;
}
