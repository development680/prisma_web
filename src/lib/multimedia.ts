import "server-only";

import { createClient } from "@/lib/supabase/server";
import { CATALOGO, type Contenido, type SeccionMultimedia } from "@/content/catalogo";

// Podcast, Empoderamiento y Global Education: lo que se carga desde el panel admin de PRISMA
// («Podcast y videos») y se guarda en la tabla multimedia_items. Solo se ve lo publicado.
// Si la tabla todavía no existe (falta correr la migración 28), queda lo que haya en content/catalogo.ts.
type Fila = {
  id: string;
  titulo: string;
  descripcion: string | null;
  serie: string | null;
  duracion: string | null;
  imagen_url: string | null;
  tipo: string;
  url: string;
};

const COLUMNAS = "id, titulo, descripcion, serie, duracion, imagen_url, tipo, url";
const ES_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function aContenido(f: Fila): Contenido {
  return {
    id: f.id,
    titulo: f.titulo,
    descripcion: f.descripcion ?? "",
    serie: f.serie ?? undefined,
    duracion: f.duracion ?? undefined,
    imagen: f.imagen_url ?? undefined,
    youtube: f.tipo === "youtube" ? f.url : undefined,
    audio: f.tipo === "audio" ? f.url : undefined,
    spotify: f.tipo === "spotify" ? f.url : undefined,
    enlace: f.tipo === "enlace" ? f.url : undefined,
  };
}

export async function getContenidos(seccion: SeccionMultimedia): Promise<Contenido[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("multimedia_items").select(COLUMNAS).eq("seccion", seccion).eq("published", true).order("position", { ascending: true }).order("created_at", { ascending: true });
  return [...((data as Fila[] | null) ?? []).map(aContenido), ...CATALOGO[seccion]];
}

export async function getContenido(seccion: SeccionMultimedia, id: string): Promise<Contenido | null> {
  if (ES_ID.test(id)) {
    const supabase = await createClient();
    const { data } = await supabase.from("multimedia_items").select(COLUMNAS).eq("id", id).eq("seccion", seccion).eq("published", true).maybeSingle();
    return data ? aContenido(data as Fila) : null;
  }
  return CATALOGO[seccion].find((c) => c.id === id) ?? null;
}

// Cuántos contenidos publicados hay en cada sección (para las tarjetas del inicio).
export async function getConteosMultimedia(): Promise<Record<SeccionMultimedia, number>> {
  const conteo: Record<SeccionMultimedia, number> = {
    podcast: CATALOGO.podcast.length,
    empoderamiento: CATALOGO.empoderamiento.length,
    "global-education": CATALOGO["global-education"].length,
  };
  const supabase = await createClient();
  const { data } = await supabase.from("multimedia_items").select("seccion").eq("published", true);
  for (const f of data ?? []) {
    if (f.seccion in conteo) conteo[f.seccion as SeccionMultimedia] += 1;
  }
  return conteo;
}

export type ContenidoReciente = { seccion: SeccionMultimedia; contenido: Contenido; fecha: string };

// Lo último que se publicó en las tres secciones, con su fecha real, lo más nuevo primero.
export async function getRecientes(limite: number): Promise<ContenidoReciente[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("multimedia_items")
    .select(COLUMNAS + ", seccion, created_at")
    .eq("published", true)
    .order("created_at", { ascending: false })
    .limit(limite);
  return ((data as unknown as (Fila & { seccion: SeccionMultimedia; created_at: string })[] | null) ?? []).map((f) => ({ seccion: f.seccion, contenido: aContenido(f), fecha: f.created_at }));
}
