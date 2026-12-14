import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEditorCurso } from "@/lib/admin/courses-actions";
import { CursoDetalleClient } from "./CursoDetalleClient";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Curso | Panel admin Prisma" };

export default async function AdminCursoPage(props: PageProps<"/admin/cursos/[id]">) {
  await requireAdmin();
  const { id } = await props.params;
  const editor = await getEditorCurso(id);
  if (!editor) notFound();
  return <CursoDetalleClient editor={editor} />;
}
