import type { Contenido } from "@/content/catalogo";
import { getYoutubeVideoId } from "@/lib/youtube";

// Imagen de portada de un contenido: la que se cargó o, si es de YouTube, su miniatura. Sin ninguna, null.
export function miniatura(c: Contenido): string | null {
  if (c.imagen) return c.imagen;
  if (c.youtube) {
    const id = getYoutubeVideoId(c.youtube);
    if (id) return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  }
  return null;
}

export const esVideo = (c: Contenido) => !!c.youtube;
