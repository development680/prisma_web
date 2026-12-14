import { getYoutubeEmbedUrl } from "@/lib/youtube";

export type RecursoKind = "video" | "audio" | "presentacion" | "lectura" | "cuestionario" | "enlace";

export const RECURSO_KINDS: { value: RecursoKind; label: string; plural: string; ayuda: string }[] = [
  { value: "video", label: "Video", plural: "Videos", ayuda: "Enlace del video en el canal de PENSER (YouTube)." },
  { value: "audio", label: "Audio / podcast", plural: "Audios", ayuda: "Enlace del audio en Google Drive." },
  { value: "presentacion", label: "Presentación", plural: "Presentaciones", ayuda: "Enlace del PDF o de la presentación en Google Drive." },
  { value: "lectura", label: "Lectura", plural: "Lecturas", ayuda: "Enlace del documento, o de la carpeta de lecturas, en Google Drive." },
  { value: "cuestionario", label: "Cuestionario", plural: "Cuestionarios", ayuda: "Enlace del cuestionario (documento o formulario)." },
  { value: "enlace", label: "Otro enlace", plural: "Enlaces", ayuda: "Cualquier otra página web." },
];

export function kindLabel(kind: RecursoKind): string {
  return RECURSO_KINDS.find((k) => k.value === kind)?.label ?? "Enlace";
}

export function esKind(valor: string): valor is RecursoKind {
  return RECURSO_KINDS.some((k) => k.value === valor);
}

// Solo se aceptan enlaces https (nada de javascript:, data:, http:, etc.).
export function urlSegura(url: string): string | null {
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export type VistaRecurso =
  | { tipo: "youtube"; embed: string; abrir: string }
  | { tipo: "drive"; embed: string; abrir: string }
  | { tipo: "audio"; src: string; abrir: string }
  | { tipo: "carpeta"; abrir: string }
  | { tipo: "enlace"; abrir: string };

// Decide cómo mostrar un recurso a partir de su enlace: los videos de YouTube y
// los archivos de Google Drive/Docs se ven dentro de la página; el resto (carpetas,
// páginas externas) se abre en otra pestaña. Los iframes solo apuntan a YouTube
// (modo sin cookies), Drive y Docs: nunca a una dirección arbitraria.
export function clasificarRecurso(urlOriginal: string): VistaRecurso | null {
  const url = urlSegura(urlOriginal);
  if (!url) return null;
  const u = new URL(url);

  const yt = getYoutubeEmbedUrl(url);
  if (yt) return { tipo: "youtube", embed: yt, abrir: url };

  // PDF subido por la administración al almacenamiento propio (bucket público "cursos").
  const propio = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : "";
  if (propio && u.hostname === propio && u.pathname.startsWith("/storage/v1/object/public/cursos/")) {
    const ruta = u.pathname.toLowerCase();
    if (ruta.endsWith(".pdf")) return { tipo: "drive", embed: url, abrir: url };
    // Audio del podcast subido por la administración: se escucha con el reproductor de la página.
    if (/\.(mp3|m4a|wav|ogg|aac|webm)$/.test(ruta)) return { tipo: "audio", src: url, abrir: url };
  }

  if (u.hostname === "drive.google.com") {
    if (u.pathname.startsWith("/drive/") || u.pathname.startsWith("/folderview")) {
      return { tipo: "carpeta", abrir: url };
    }
    const m = u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)/);
    const id = m?.[1] ?? (u.pathname === "/open" ? u.searchParams.get("id") : null);
    if (id && /^[A-Za-z0-9_-]+$/.test(id)) return { tipo: "drive", embed: `https://drive.google.com/file/d/${id}/preview`, abrir: url };
    return { tipo: "carpeta", abrir: url };
  }

  if (u.hostname === "docs.google.com") {
    const m = u.pathname.match(/^\/(document|presentation|spreadsheets)\/d\/([A-Za-z0-9_-]+)/);
    if (m) return { tipo: "drive", embed: `https://docs.google.com/${m[1]}/d/${m[2]}/preview`, abrir: url };
  }

  return { tipo: "enlace", abrir: url };
}
