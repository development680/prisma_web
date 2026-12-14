import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/guard";
import { calificarVistaPrevia, completarVistaPrevia, getDocVistaPrevia } from "@/lib/admin/courses-actions";
import { ICONO_DE_PASO, bloqueTieneContenido, esArchivoDelCurso, tipoDeTipos, type BloqueDoc } from "@/lib/cursos/bloques";
import { getYoutubeEmbedUrl, getYoutubeVideoId } from "@/lib/youtube";
import { clasificarRecurso } from "@/lib/cursos/recursos";
import { limpiarTextoRico } from "@/lib/cursos/limpiar";
import { createClient } from "@/lib/supabase/server";
import type { BloqueFacil, PasoFacil } from "@/lib/cursos/vista";
import { ReproductorUnidad } from "@/components/facil/ReproductorUnidad";

export const metadata: Metadata = { title: "Vista previa | Panel admin PRISMA", robots: { index: false } };

// Cómo verá la persona una unidad, leyendo el borrador guardado (si no hay, lo publicado). Solo administración.
// El cuestionario se puede probar: se califica con las respuestas del borrador y no guarda nada.
function aBloque(b: BloqueDoc, actividades: Map<string, string>, cursoId: string): BloqueFacil | null {
  if (!bloqueTieneContenido(b)) return null;
  switch (b.tipo) {
    case "texto":
      return { id: b.id, tipo: "texto", html: limpiarTextoRico(b.html) };
    case "imagen":
      return { id: b.id, tipo: "imagen", url: b.url, alt: b.alt, pie: b.pie };
    case "video": {
      const videoId = getYoutubeVideoId(b.url);
      const embed = getYoutubeEmbedUrl(b.url);
      return videoId && embed ? { id: b.id, tipo: "video", videoId, embed, titulo: b.titulo } : null;
    }
    case "audio":
      return { id: b.id, tipo: "audio", url: b.url, titulo: b.titulo };
    case "pdf": {
      if (esArchivoDelCurso(b.url)) return { id: b.id, tipo: "pdf", embed: b.descargar ? b.url : `${b.url}#toolbar=0&navpanes=0`, abrir: b.url, titulo: b.titulo, nombre: b.nombre, descargar: b.descargar };
      const v = clasificarRecurso(b.url);
      return v && v.tipo === "drive" ? { id: b.id, tipo: "pdf", embed: v.embed, abrir: v.abrir, titulo: b.titulo, nombre: b.nombre, descargar: false } : null;
    }
    case "archivo":
      return { id: b.id, tipo: "archivo", url: b.url, nombre: b.nombre, tamano: b.tamano, descripcion: b.descripcion };
    case "boton":
      return { id: b.id, tipo: "boton", texto: b.texto, url: b.url, nueva: b.nueva };
    case "quiz":
      return { id: b.id, tipo: "quiz", preguntas: b.preguntas.map((q) => ({ id: q.id, question: q.question, options: q.options })), minimo: b.minimo, intentos: 0, mezclar: b.mezclar, mostrar: b.mostrar, aprobado: false, mejorNota: null, usados: 0 };
    case "actividad": {
      const titulo = b.actividadId ? actividades.get(b.actividadId) : undefined;
      return titulo ? { id: b.id, tipo: "actividad", titulo, texto: b.texto, href: `/admin/cursos/${cursoId}` } : null;
    }
  }
}

export default async function VistaPreviaUnidad({ params }: PageProps<"/formacion/[id]/previa/[n]">) {
  await requireAdmin();
  const { id, n } = await params;
  const indice = Math.floor(Number(n)) - 1;
  const curso = await getDocVistaPrevia(id);
  const unidad = curso?.doc.unidades[indice];
  if (!curso || !unidad) notFound();
  const { doc } = curso;

  const { data: acts } = await (await createClient()).from("course_activities").select("id, title").eq("course_id", id);
  const actividades = new Map((acts ?? []).map((a) => [a.id as string, a.title as string]));

  const pasos: PasoFacil[] = unidad.pasos.flatMap((p) => {
    const bloques = p.bloques.flatMap((b) => aBloque(b, actividades, id) ?? []);
    if (bloques.length === 0) return [];
    const quiz = bloques.some((b) => b.tipo === "quiz");
    return [{ id: p.id, titulo: p.title || "Paso", icono: ICONO_DE_PASO[tipoDeTipos(bloques.map((b) => b.tipo))], bloques, quiz, aprobado: !quiz }];
  });

  const base = `/formacion/${id}/previa`;
  return (
    <ReproductorUnidad
      conRiel
      cursoTitulo={doc.title}
      volverHref={`/admin/cursos/${id}`}
      unidadNumero={indice + 1}
      unidadesTotal={doc.unidades.length}
      unidadTitulo={unidad.title}
      unidadId={unidad.id}
      pasos={pasos}
      inicial={0}
      hecha={false}
      siguienteHref={doc.unidades[indice + 1] ? `${base}/${indice + 2}` : null}
      anteriorHref={indice > 0 ? `${base}/${indice}` : null}
      borrador
      avisoBorrador={`Vista previa del borrador guardado${curso.published ? " (las personas siguen viendo la versión publicada hasta que publiques)" : ""}. Lo que hagas aquí no se guarda.`}
      enviar={calificarVistaPrevia.bind(null, id, indice)}
      completar={completarVistaPrevia}
    />
  );
}
