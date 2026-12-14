import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormacion, getPasosPorUnidad } from "@/lib/formaciones";
import { getActividadesCurso } from "@/lib/actividades";
import { PortadaCurso } from "@/components/facil/PortadaCurso";
import { ActividadesCurso } from "@/components/facil/ActividadesCurso";

export async function generateMetadata({ params }: PageProps<"/formacion/[id]">): Promise<Metadata> {
  const { id } = await params;
  const f = await getFormacion(id);
  return { title: f ? `${f.title} | PRISMA` : "Formación | PRISMA" };
}

export default async function FormacionFacil({ params }: PageProps<"/formacion/[id]">) {
  const { id } = await params;
  const f = await getFormacion(id);
  if (!f) notFound();
  const [pasos, actividades] = await Promise.all([getPasosPorUnidad(f), getActividadesCurso(f.id)]);

  return (
    <>
    <PortadaCurso
      titulo={f.title}
      categoria={f.topic}
      descripcion={f.description}
      color="#aebd52"
      imagen={f.thumbnailUrl ?? f.welcomeImageUrl}
      minutos={f.totalMinutos}
      pct={f.pct}
      hechas={f.hechas}
      baseHref={`/formacion/${f.id}`}
      volverHref="/formacion"
      volverTexto="Formación"
      borrador={false}
      unidades={f.unidades.map((u) => ({ id: u.id, titulo: u.title, descripcion: u.description, estado: u.estado, pasos: pasos[u.id] ?? [] }))}
    />
    {actividades && <ActividadesCurso datos={actividades} />}
    </>
  );
}
