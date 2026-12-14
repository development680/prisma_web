"use server";

import { createClient } from "@/lib/supabase/server";
import { DIMENSIONS } from "@/lib/dimensions";
import { JUEGOS } from "@/lib/juegos";
import { CATALOGO, type SeccionMultimedia } from "@/content/catalogo";
import { COLORES_DIMENSION, RUTAS } from "@/lib/plataforma";

export type ResultadoBusqueda = { titulo: string; tipo: string; color: string; href: string; imagen: string | null };

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const TIPO_MULTIMEDIA: Record<SeccionMultimedia, { tipo: string; ruta: string; color: string }> = {
  podcast: { tipo: "Podcast", ruta: "/podcast", color: RUTAS.podcast.color },
  empoderamiento: { tipo: "Empoderamiento", ruta: "/empoderamiento", color: RUTAS.empoderamiento.color },
  "global-education": { tipo: "Global Education", ruta: "/global-education", color: RUTAS.global.color },
};

// Búsqueda global (la caja de arriba): dimensiones, formaciones, e-books, podcast, videos, Global Education y juegos.
// Es todo el catálogo publicado, que es chico, así que se filtra aquí sin tildes ni mayúsculas.
export async function buscar(consulta: string): Promise<ResultadoBusqueda[]> {
  const q = norm(consulta.trim());
  if (q.length < 2 || q.length > 80) return [];

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const [cursos, libros, multimedia] = await Promise.all([
    supabase.from("courses").select("id, title, thumbnail_url, welcome_image_url").eq("published", true),
    supabase.from("libros_catalogo").select("id, title, author, image_url"),
    supabase.from("multimedia_items").select("id, seccion, titulo, imagen_url").eq("published", true),
  ]);

  const todo: ResultadoBusqueda[] = [
    ...DIMENSIONS.map((d, i) => ({ titulo: d.title, tipo: "Dimensión", color: COLORES_DIMENSION[i] ?? "#aebd52", href: `/actividades/${d.slug}`, imagen: null })),
    ...(cursos.data ?? []).map((c) => ({ titulo: c.title as string, tipo: "Formación", color: RUTAS.formacion.color, href: `/formacion/${c.id}`, imagen: ((c.thumbnail_url ?? c.welcome_image_url) as string | null) ?? null })),
    ...(libros.data ?? []).map((l) => ({ titulo: l.title as string, tipo: "E-book", color: RUTAS.ebooks.color, href: `/ebooks/${l.id}`, imagen: (l.image_url as string | null) ?? null, extra: l.author as string })),
    ...(multimedia.data ?? []).flatMap((m) => {
      const t = TIPO_MULTIMEDIA[m.seccion as SeccionMultimedia];
      return t ? [{ titulo: m.titulo as string, tipo: t.tipo, color: t.color, href: `${t.ruta}/${m.id}`, imagen: (m.imagen_url as string | null) ?? null }] : [];
    }),
    ...(Object.keys(CATALOGO) as SeccionMultimedia[]).flatMap((s) =>
      CATALOGO[s].map((c) => ({ titulo: c.titulo, tipo: TIPO_MULTIMEDIA[s].tipo, color: TIPO_MULTIMEDIA[s].color, href: `${TIPO_MULTIMEDIA[s].ruta}/${c.id}`, imagen: c.imagen ?? null })),
    ),
    ...JUEGOS.map((j) => ({ titulo: j.titulo, tipo: "Juego", color: RUTAS.juegos.color, href: `/juegos/${j.slug}`, imagen: null })),
  ];

  return todo
    .filter((x) => norm(`${x.titulo} ${x.tipo} ${"extra" in x ? x.extra : ""}`).includes(q))
    .slice(0, 8)
    .map(({ titulo, tipo, color, href, imagen }) => ({ titulo, tipo, color, href, imagen }));
}
