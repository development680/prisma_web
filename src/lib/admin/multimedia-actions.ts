"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireStaff } from "./guard";
import { esSeccionMM, esTipoMM, validarEnlaceMM, type MultimediaAdmin } from "@/lib/multimedia-admin";

// Archivos que se suben desde el panel: van al mismo bucket público que los cursos.
const BUCKET = "cursos";
const IMAGENES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
const AUDIOS = { "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/wav": "wav", "audio/x-wav": "wav", "audio/ogg": "ogg", "audio/webm": "webm" } as const;
const TIPOS_BUCKET = { ...IMAGENES, "application/pdf": "pdf", ...AUDIOS } as const;
const PREFIJOS = { audio: "multimedia-audio", imagen: "multimedia-imagen" } as const;
const ES_ID = /^[0-9a-f-]{36}$/i;

type Fila = {
  id: string;
  seccion: string;
  titulo: string;
  descripcion: string;
  serie: string | null;
  duracion: string | null;
  imagen_url: string | null;
  tipo: string;
  url: string;
  position: number;
  published: boolean;
};

function aItem(f: Fila): MultimediaAdmin | null {
  if (!esSeccionMM(f.seccion) || !esTipoMM(f.tipo)) return null;
  return {
    id: f.id,
    seccion: f.seccion,
    titulo: f.titulo,
    descripcion: f.descripcion ?? "",
    serie: f.serie ?? "",
    duracion: f.duracion ?? "",
    imagenUrl: f.imagen_url,
    tipo: f.tipo,
    url: f.url,
    position: f.position,
    published: f.published,
  };
}

// La tabla se crea con la migración 28; si todavía no existe, la pantalla avisa en vez de fallar.
const TABLA_FALTA = new Set(["PGRST205", "PGRST200", "42P01"]);

export async function getMultimediaAdmin(): Promise<{ items: MultimediaAdmin[]; falta: boolean; error?: string }> {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase.from("multimedia_items").select("id, seccion, titulo, descripcion, serie, duracion, imagen_url, tipo, url, position, published").order("seccion").order("position").order("created_at");
  if (error) return { items: [], falta: TABLA_FALTA.has(error.code ?? ""), error: error.message };
  return { items: (data as Fila[]).map(aItem).filter((i): i is MultimediaAdmin => !!i), falta: false };
}

export type ResultadoMM = { ok: true; id: string } | { ok: false; error: string };

const texto = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);

// Crea o actualiza un contenido. «publicar» = "1" lo publica, "0" lo deja en borrador, vacío no cambia el estado.
export async function guardarMultimedia(fd: FormData): Promise<ResultadoMM> {
  const { supabase } = await requireStaff();

  const id = texto(fd, "id", 40);
  if (id && !ES_ID.test(id)) return { ok: false, error: "Contenido no válido." };
  const seccion = texto(fd, "seccion", 40);
  const tipo = texto(fd, "tipo", 20);
  if (!esSeccionMM(seccion)) return { ok: false, error: "Elige la sección." };
  if (!esTipoMM(tipo)) return { ok: false, error: "Elige cómo se publica (YouTube, audio, Spotify o enlace)." };

  const titulo = texto(fd, "titulo", 200);
  if (!titulo) return { ok: false, error: "Escribe el título." };
  const enlace = validarEnlaceMM(tipo, String(fd.get("url") ?? ""));
  if (!enlace.ok) return { ok: false, error: enlace.error };

  const imagenCruda = texto(fd, "imagen_url", 1000);
  let imagen: string | null = null;
  if (imagenCruda) {
    const v = validarEnlaceMM("enlace", imagenCruda);
    if (!v.ok) return { ok: false, error: "La imagen no es válida. Súbela de nuevo." };
    imagen = v.url;
  }

  const publicar = texto(fd, "publicar", 1);
  const campos = {
    seccion,
    titulo,
    descripcion: texto(fd, "descripcion", 2000),
    serie: texto(fd, "serie", 120) || null,
    duracion: texto(fd, "duracion", 40) || null,
    imagen_url: imagen,
    tipo,
    url: enlace.url,
    updated_at: new Date().toISOString(),
    ...(publicar === "1" ? { published: true } : publicar === "0" ? { published: false } : {}),
  };

  // Orden: si no se indica, va al final de su sección.
  let position = Math.round(Number(fd.get("position")));
  if (!Number.isFinite(position) || position < 1) {
    const { data } = await supabase.from("multimedia_items").select("position").eq("seccion", seccion).order("position", { ascending: false }).limit(1);
    position = (data?.[0]?.position ?? 0) + 1;
  }
  position = Math.min(position, 9999);

  if (id) {
    const { error } = await supabase.from("multimedia_items").update({ ...campos, position }).eq("id", id);
    if (error) return { ok: false, error: "No se pudo guardar. Inténtalo de nuevo." };
    revalidatePath("/admin/multimedia");
    return { ok: true, id };
  }
  const { data, error } = await supabase
    .from("multimedia_items")
    .insert({ ...campos, position, published: publicar === "1" })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "No se pudo guardar. Inténtalo de nuevo." };
  revalidatePath("/admin/multimedia");
  return { ok: true, id: data.id };
}

export async function publicarMultimedia(id: string, publicar: boolean): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireStaff();
  if (!ES_ID.test(id)) return { ok: false, error: "Contenido no válido." };
  const { error } = await supabase.from("multimedia_items").update({ published: publicar, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, error: "No se pudo cambiar el estado." };
  revalidatePath("/admin/multimedia");
  return { ok: true };
}

// Ruta dentro del bucket de un archivo que subió el panel (audio o imagen), o null si es un enlace externo.
function rutaPropia(url: string | null): string | null {
  if (!url) return null;
  const base = `/storage/v1/object/public/${BUCKET}/`;
  try {
    const u = new URL(url);
    const propio = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : "";
    if (!propio || u.hostname !== propio || !u.pathname.startsWith(base)) return null;
    const ruta = decodeURIComponent(u.pathname.slice(base.length));
    return Object.values(PREFIJOS).some((p) => ruta.startsWith(`${p}/`)) && !ruta.includes("..") ? ruta : null;
  } catch {
    return null;
  }
}

export async function eliminarMultimedia(id: string): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireStaff();
  if (!ES_ID.test(id)) return { ok: false, error: "Contenido no válido." };
  const { data: previo } = await supabase.from("multimedia_items").select("url, imagen_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("multimedia_items").delete().eq("id", id);
  if (error) return { ok: false, error: "No se pudo eliminar." };
  // También se borran el audio y la imagen que se habían subido (si fallara, el contenido ya quedó eliminado).
  const archivos = [rutaPropia(previo?.url ?? null), rutaPropia(previo?.imagen_url ?? null)].filter((r): r is string => !!r);
  if (archivos.length > 0) {
    try {
      await createAdminClient().storage.from(BUCKET).remove(archivos);
    } catch {
      // sin importancia: solo queda un archivo sin usar en el almacenamiento
    }
  }
  revalidatePath("/admin/multimedia");
  return { ok: true };
}

// ---------- Archivos (audio e imagen) ----------
// El navegador sube el archivo directo al almacenamiento con un permiso de un solo uso;
// así los audios grandes no pasan por el servidor.
export async function prepararSubidaMultimedia(destino: "audio" | "imagen", tipo: string): Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }> {
  await requireStaff();
  const extension = TIPOS_BUCKET[tipo as keyof typeof TIPOS_BUCKET];
  const esAudio = !!extension && (Object.values(AUDIOS) as string[]).includes(extension);
  const esImagen = !!extension && (Object.values(IMAGENES) as string[]).includes(extension);
  if (destino === "audio" && !esAudio) return { ok: false, error: "El audio debe ser MP3, M4A, WAV, OGG o AAC." };
  if (destino === "imagen" && !esImagen) return { ok: false, error: "La imagen debe ser JPG, PNG o WEBP." };
  if (destino !== "audio" && destino !== "imagen") return { ok: false, error: "Archivo no válido." };

  const admin = createAdminClient();
  const opciones = { public: true, fileSizeLimit: 50 * 1024 * 1024, allowedMimeTypes: Object.keys(TIPOS_BUCKET) };
  const { error: errBucket } = await admin.storage.createBucket(BUCKET, opciones);
  if (errBucket) await admin.storage.updateBucket(BUCKET, opciones);
  const path = `${PREFIJOS[destino]}/${crypto.randomUUID()}-${Date.now()}.${extension}`;
  const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "No se pudo preparar la subida del archivo." };
  return { ok: true, path, token: data.token };
}

export async function direccionArchivoMultimedia(path: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  await requireStaff();
  const propio = Object.values(PREFIJOS).some((p) => path.startsWith(`${p}/`)) && !path.includes("..");
  if (!propio) return { ok: false, error: "Archivo no válido." };
  return { ok: true, url: createAdminClient().storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}
