import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getUnidad } from "@/lib/formaciones";
import { completarUnidad, enviarCuestionario } from "@/lib/formaciones-actions";
import { ReproductorUnidad } from "@/components/facil/ReproductorUnidad";

export async function generateMetadata({ params }: PageProps<"/formacion/[id]/[unidad]">): Promise<Metadata> {
  const { id, unidad } = await params;
  const d = await getUnidad(id, unidad);
  return { title: d ? `${d.unidad.title} | ${d.formacion.title} | PRISMA` : "Unidad | PRISMA" };
}

export default async function UnidadFacil({ params, searchParams }: PageProps<"/formacion/[id]/[unidad]">) {
  const { id, unidad: unidadId } = await params;
  const { paso: pasoParam } = await searchParams;
  const d = await getUnidad(id, unidadId);
  if (!d) notFound();

  const { formacion, unidad, indice, anterior, siguiente, pasos } = d;
  const base = `/formacion/${formacion.id}/${unidad.id}`;

  // Se puede abrir cualquier paso, salvo los que vienen después de un cuestionario que aún no se aprobó.
  const iPendiente = pasos.findIndex((p) => p.quiz && !p.aprobado);
  const limite = iPendiente >= 0 ? iPendiente : pasos.length - 1;
  const pedido = Math.max(1, Math.floor(Number(Array.isArray(pasoParam) ? pasoParam[0] : pasoParam)) || 1);
  if (pasos.length > 0 && pedido - 1 > limite) redirect(`${base}?paso=${limite + 1}`);

  return (
    <ReproductorUnidad
      conRiel
      cursoTitulo={formacion.title}
      volverHref={`/formacion/${formacion.id}`}
      unidadNumero={indice + 1}
      unidadesTotal={formacion.unidades.length}
      unidadTitulo={unidad.title}
      unidadId={unidad.id}
      pasos={pasos}
      inicial={Math.min(pedido, Math.max(pasos.length, 1)) - 1}
      hecha={unidad.estado === "hecha"}
      siguienteHref={siguiente ? `/formacion/${formacion.id}/${siguiente.id}` : null}
      anteriorHref={anterior ? `/formacion/${formacion.id}/${anterior.id}` : null}
      borrador={false}
      enviar={enviarCuestionario.bind(null, formacion.id, unidad.id)}
      completar={completarUnidad.bind(null, formacion.id, unidad.id)}
    />
  );
}
