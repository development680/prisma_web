// Catálogo de las secciones multimedia: Podcast, Empoderamiento y Global Education.
//
// El contenido real se carga desde el panel admin de PRISMA («Podcast y videos»), que lo guarda
// en la base de datos (tabla multimedia_items); no hace falta tocar este archivo.
// Lo que se agregue aquí se muestra además de lo cargado en el panel (sirve como respaldo).
// Cada sección arranca VACÍA a propósito: la pantalla muestra "Muy pronto" mientras no haya nada.
//
// Ejemplo (borra los // para usarlo):
//
//   {
//     id: "jardinero-1-tu-jardin-por-dentro",     // sin espacios ni tildes; es parte de la dirección
//     titulo: "Tu jardín por dentro",
//     descripcion: "Un inventario sencillo para recuperar la claridad.",
//     serie: "El jardinero de la mente",          // opcional: agrupa videos de una misma serie
//     duracion: "8 min",                          // opcional
//     youtube: "https://www.youtube.com/watch?v=XXXXXXXXXXX",
//   },
//
// Formas de publicar (usa UNA por contenido):
//   youtube  → enlace de YouTube (video normal, corto o "no listado").
//   audio    → enlace directo (https) a un archivo de audio .mp3.
//   spotify  → enlace de un episodio de Spotify (https://open.spotify.com/episode/...).
//   enlace   → una página externa (se abre en otra pestaña), si no es ninguna de las anteriores.
// "imagen" es opcional (https); con YouTube se usa la miniatura del video automáticamente.

export type Contenido = {
  id: string;
  titulo: string;
  descripcion: string;
  serie?: string;
  duracion?: string;
  imagen?: string;
  youtube?: string;
  audio?: string;
  spotify?: string;
  enlace?: string;
};

export type SeccionMultimedia = "podcast" | "empoderamiento" | "global-education";

export const CATALOGO: Record<SeccionMultimedia, Contenido[]> = {
  podcast: [],
  empoderamiento: [],
  "global-education": [],
};
