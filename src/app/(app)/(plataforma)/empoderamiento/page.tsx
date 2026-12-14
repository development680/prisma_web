import type { Metadata } from "next";
import { getContenidos } from "@/lib/multimedia";
import { getAvisos } from "@/lib/avisos";
import { miniatura } from "@/lib/multimedia-vista";
import { COLORES_SERIE, RUTAS } from "@/lib/plataforma";
import { Cab, MuyPronto, Pag } from "@/components/plataforma/Pagina";
import { FilasVideos, type GrupoVideos } from "@/components/plataforma/FilasVideos";

export const metadata: Metadata = { title: "Empoderamiento | PRISMA" };

export default async function Empoderamiento() {
  const [items, avisos] = await Promise.all([getContenidos("empoderamiento"), getAvisos()]);

  // Los videos se agrupan por la serie que se les puso en el panel; los que no tienen serie van juntos al final.
  const porSerie = new Map<string, GrupoVideos>();
  for (const c of items) {
    const titulo = c.serie?.trim() || "Más videos";
    if (!porSerie.has(titulo)) porSerie.set(titulo, { clave: titulo, titulo, color: "", items: [] });
    porSerie.get(titulo)!.items.push({ id: c.id, titulo: c.titulo, duracion: c.duracion ?? null, img: miniatura(c) });
  }
  const grupos = [...porSerie.values()].sort((a, b) => (a.titulo === "Más videos" ? 1 : 0) - (b.titulo === "Más videos" ? 1 : 0));
  grupos.forEach((g, i) => (g.color = COLORES_SERIE[i % COLORES_SERIE.length]));

  return (
    <Pag color={RUTAS.empoderamiento.color}>
      <Cab ruta={RUTAS.empoderamiento} sub="Videos cortos que te inspiran y te dan herramientas, organizados por serie." />
      {grupos.length === 0 ? (
        <MuyPronto titulo="Los primeros videos llegan muy pronto" texto="Estamos preparando este contenido. Cuando esté listo, lo vas a encontrar aquí." seccion="empoderamiento" avisado={avisos.includes("empoderamiento")} />
      ) : (
        <FilasVideos grupos={grupos} ruta="/empoderamiento" />
      )}
    </Pag>
  );
}
