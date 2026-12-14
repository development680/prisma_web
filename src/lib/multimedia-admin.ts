// Podcast, Empoderamiento y Global Education de PRISMA fácil: lo que se carga desde el panel admin.
// (Sin "server-only": lo usan tanto el servidor como la pantalla del panel.)
import { getYoutubeVideoId } from "@/lib/youtube";

export const SECCIONES_MM = [
  { valor: "podcast", nombre: "Podcast" },
  { valor: "empoderamiento", nombre: "Empoderamiento" },
  { valor: "global-education", nombre: "Global Education" },
] as const;
export type SeccionMM = (typeof SECCIONES_MM)[number]["valor"];

export const TIPOS_MM = [
  { valor: "youtube", nombre: "Video de YouTube", ayuda: "Pega el enlace del video (normal, corto o «no listado»)." },
  { valor: "audio", nombre: "Audio", ayuda: "Sube el archivo de audio desde tu computador, o pega el enlace directo de un MP3." },
  { valor: "spotify", nombre: "Episodio de Spotify", ayuda: "Pega el enlace del episodio (empieza con https://open.spotify.com/episode/…)." },
  { valor: "enlace", nombre: "Otro enlace", ayuda: "Una página externa: se abre en otra pestaña." },
] as const;
export type TipoMM = (typeof TIPOS_MM)[number]["valor"];

export const esSeccionMM = (s: string): s is SeccionMM => SECCIONES_MM.some((x) => x.valor === s);
export const esTipoMM = (t: string): t is TipoMM => TIPOS_MM.some((x) => x.valor === t);

export type MultimediaAdmin = {
  id: string;
  seccion: SeccionMM;
  titulo: string;
  descripcion: string;
  serie: string;
  duracion: string;
  imagenUrl: string | null;
  tipo: TipoMM;
  url: string;
  position: number;
  published: boolean;
};

function https(url: string): URL | null {
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

// Devuelve el enlace limpio si sirve para ese tipo, o un texto con lo que falta corregir.
export function validarEnlaceMM(tipo: TipoMM, url: string): { ok: true; url: string } | { ok: false; error: string } {
  const u = https(url);
  if (!u) return { ok: false, error: "El enlace debe empezar con https://" };
  if (tipo === "youtube" && !getYoutubeVideoId(u.toString())) return { ok: false, error: "Ese enlace no es de un video de YouTube." };
  if (tipo === "spotify") {
    if (u.hostname !== "open.spotify.com" || !/^\/(?:embed\/)?(episode|show)\/[A-Za-z0-9]+/.test(u.pathname)) {
      return { ok: false, error: "El enlace de Spotify debe ser de un episodio (open.spotify.com/episode/…)." };
    }
  }
  return { ok: true, url: u.toString() };
}
