import type { Metadata } from "next";
import { getContenidos } from "@/lib/multimedia";
import { getAvisos } from "@/lib/avisos";
import { esVideo, miniatura } from "@/lib/multimedia-vista";
import { COLORES_SERIE, RUTAS } from "@/lib/plataforma";
import { Cab, MuyPronto, Pag } from "@/components/plataforma/Pagina";
import { DestinosGlobal, type Destino } from "@/components/plataforma/DestinosGlobal";

export const metadata: Metadata = { title: "Global Education | PRISMA" };

export default async function GlobalEducation() {
  const [items, avisos] = await Promise.all([getContenidos("global-education"), getAvisos()]);

  const series: string[] = [];
  const destinos: Destino[] = items.map((c) => {
    const serie = c.serie?.trim() || "Global Education";
    if (!series.includes(serie)) series.push(serie);
    return { id: c.id, titulo: c.titulo, serie, descripcion: c.descripcion, color: COLORES_SERIE[series.indexOf(serie) % COLORES_SERIE.length], img: miniatura(c), video: esVideo(c) };
  });

  return (
    <Pag color={RUTAS.global.color}>
      <Cab ruta={RUTAS.global} sub="El contenido de Global Education by PENSER: ciudades, culturas y universidades del mundo." />
      {destinos.length === 0 ? (
        <MuyPronto titulo="Este contenido llega muy pronto" texto="Estamos preparando esta sección. Cuando esté lista, la vas a encontrar aquí." seccion="global-education" avisado={avisos.includes("global-education")} />
      ) : (
        <DestinosGlobal destinos={destinos} />
      )}
    </Pag>
  );
}
