import type { Metadata } from "next";
import { getAdminCursos } from "@/lib/admin/courses-actions";
import { CursosClient } from "./CursosClient";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Cursos | Panel admin Prisma" };

export default async function AdminCursosPage() {
  await requireAdmin();
  const cursos = await getAdminCursos();
  return <CursosClient cursos={cursos} />;
}
