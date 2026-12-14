"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "./guard";
import { MAX_ARCHIVO_MB, MIME_POR_EXTENSION, extensionDe, formatoDeExtension, type FormatoRecurso, type RecursoAdmin } from "@/lib/biblioteca-tipos";

const BUCKET_ARCHIVOS = "recursos"; // privado: el archivo completo
const BUCKET_PORTADAS = "cursos"; // público (el mismo de los cursos): imágenes de portada
const PREFIJO_PORTADA = "recurso-portada";
const IMAGENES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const ES_ID = /^[0-9a-f-]{36}$/i;
// Los archivos se guardan con un nombre generado (nunca el original: llevaría tildes, espacios o paréntesis).
const RUTA_ARCHIVO = /^[0-9a-f-]{36}-\d+\.(pdf|docx?|xlsx?|csv|txt)$/i;
const TABLA_FALTA = new Set(["PGRST205", "PGRST200", "42P01"]);

type Fila = {
  id: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  formato: string;
  archivo_path: string;
  archivo_nombre: string;
  archivo_bytes: number | null;
  portada_url: string | null;
  solo_miembros: boolean;
  position: number;
  published: boolean;
};

const aItem = (f: Fila): RecursoAdmin => ({
  id: f.id,
  titulo: f.titulo,
  descripcion: f.descripcion,
  categoria: f.categoria,
  formato: (["pdf", "word", "excel", "texto"].includes(f.formato) ? f.formato : "pdf") as FormatoRecurso,
  bytes: f.archivo_bytes,
  portada: f.portada_url,
  soloMiembros: f.solo_miembros,
  archivoNombre: f.archivo_nombre,
  archivoPath: f.archivo_path,
  position: f.position,
  published: f.published,
});

export async function getRecursosAdmin(): Promise<{ items: RecursoAdmin[]; falta: boolean; error?: string }> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("recursos")
    .select("id, titulo, descripcion, categoria, formato, archivo_path, archivo_nombre, archivo_bytes, portada_url, solo_miembros, position, published")
    .order("position")
    .order("created_at", { ascending: false });
  if (error) return { items: [], falta: TABLA_FALTA.has(error.code ?? ""), error: error.message };
  return { items: (data as Fila[]).map(aItem), falta: false };
}

export type ResultadoRecurso = { ok: true; id: string } | { ok: false; error: string };

const texto = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);

// Ruta dentro del bucket público de una portada que subió el panel, o null si es un enlace externo.
function rutaPortada(url: string | null): string | null {
  if (!url) return null;
  const base = `/storage/v1/object/public/${BUCKET_PORTADAS}/`;
  try {
    const u = new URL(url);
    const propio = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : "";
    if (!propio || u.hostname !== propio || !u.pathname.startsWith(base)) return null;
    const ruta = decodeURIComponent(u.pathname.slice(base.length));
    return ruta.startsWith(`${PREFIJO_PORTADA}/`) && !ruta.includes("..") ? ruta : null;
  } catch {
    return null;
  }
}

async function borrarArchivos(archivo: string | null, portada: string | null) {
  try {
    const admin = createAdminClient();
    if (archivo) await admin.storage.from(BUCKET_ARCHIVOS).remove([archivo]);
    const p = rutaPortada(portada);
    if (p) await admin.storage.from(BUCKET_PORTADAS).remove([p]);
  } catch {
    // sin importancia: solo queda un archivo sin usar en el almacenamiento
  }
}

// Crea o actualiza un recurso. «publicar» = "1" lo publica, "0" lo deja en borrador, vacío no cambia el estado.
export async function guardarRecurso(fd: FormData): Promise<ResultadoRecurso> {
  const { supabase } = await requireAdmin();

  const id = texto(fd, "id", 40);
  const titulo = texto(fd, "titulo", 200);
  const archivoPath = texto(fd, "archivo_path", 200);
  const archivoNombre = texto(fd, "archivo_nombre", 200);
  if (!titulo) return { ok: false, error: "Escribe el título." };
  if (id && !ES_ID.test(id)) return { ok: false, error: "Recurso no válido." };
  if (!RUTA_ARCHIVO.test(archivoPath)) return { ok: false, error: "Sube el archivo del recurso." };
  const formato = formatoDeExtension(extensionDe(archivoPath));
  if (!formato) return { ok: false, error: "Formato de archivo no admitido." };

  const portada = texto(fd, "portada_url", 600);
  if (portada && !rutaPortada(portada) && !/^https:\/\//i.test(portada)) return { ok: false, error: "La imagen no es válida." };

  const posicion = Number.parseInt(texto(fd, "position", 6), 10);
  const bytes = Number.parseInt(texto(fd, "archivo_bytes", 14), 10);
  const publicar = texto(fd, "publicar", 1);
  const fila: Record<string, unknown> = {
    titulo,
    descripcion: texto(fd, "descripcion", 2000),
    categoria: texto(fd, "categoria", 60) || "General",
    formato,
    archivo_path: archivoPath,
    archivo_nombre: archivoNombre || `${titulo}.${extensionDe(archivoPath)}`,
    archivo_bytes: Number.isFinite(bytes) && bytes > 0 ? bytes : null,
    portada_url: portada || null,
    solo_miembros: texto(fd, "solo_miembros", 1) === "1",
    updated_at: new Date().toISOString(),
  };
  if (publicar === "1") fila.published = true;
  if (publicar === "0") fila.published = false;

  if (!id) {
    // Orden: el que se escribió o, si queda vacío, al final de la lista.
    let position = Number.isFinite(posicion) && posicion > 0 ? posicion : 0;
    if (!position) {
      const { data: ultimo } = await supabase.from("recursos").select("position").order("position", { ascending: false }).limit(1).maybeSingle();
      position = (ultimo?.position ?? 0) + 1;
    }
    const { data, error } = await supabase.from("recursos").insert({ ...fila, position }).select("id").single();
    if (error || !data) return { ok: false, error: "No se pudo guardar. Inténtalo de nuevo." };
    revalidatePath("/admin/recursos");
    revalidatePath("/recursos");
    return { ok: true, id: data.id };
  }

  if (Number.isFinite(posicion) && posicion > 0) fila.position = posicion;
  const { data: previo } = await supabase.from("recursos").select("archivo_path, portada_url").eq("id", id).maybeSingle();
  const { data, error } = await supabase.from("recursos").update(fila).eq("id", id).select("id").maybeSingle();
  if (error || !data) return { ok: false, error: "No se pudo guardar. Inténtalo de nuevo." };
  // Si se cambió el archivo o la portada, se borran los anteriores.
  await borrarArchivos(previo && previo.archivo_path !== archivoPath ? previo.archivo_path : null, previo && previo.portada_url !== (portada || null) ? previo.portada_url : null);
  revalidatePath("/admin/recursos");
  revalidatePath("/recursos");
  return { ok: true, id };
}

export async function publicarRecurso(id: string, publicar: boolean): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireAdmin();
  if (!ES_ID.test(id)) return { ok: false, error: "Recurso no válido." };
  const { error } = await supabase.from("recursos").update({ published: publicar, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return { ok: false, error: "No se pudo cambiar el estado." };
  revalidatePath("/admin/recursos");
  revalidatePath("/recursos");
  return { ok: true };
}

export async function eliminarRecurso(id: string): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireAdmin();
  if (!ES_ID.test(id)) return { ok: false, error: "Recurso no válido." };
  const { data: previo } = await supabase.from("recursos").select("archivo_path, portada_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("recursos").delete().eq("id", id);
  if (error) return { ok: false, error: "No se pudo eliminar." };
  await borrarArchivos(previo?.archivo_path ?? null, previo?.portada_url ?? null);
  revalidatePath("/admin/recursos");
  revalidatePath("/recursos");
  return { ok: true };
}

// ---------- Archivos ----------
// El navegador sube el archivo directo al almacenamiento con un permiso de un solo uso (así los archivos grandes no pasan
// por el servidor). El del recurso va a un bucket PRIVADO; la portada, al público.
export async function prepararSubidaRecurso(destino: "archivo" | "portada", nombre: string, bytes: number): Promise<{ ok: true; path: string; token: string; mime: string } | { ok: false; error: string }> {
  await requireAdmin();
  const ext = extensionDe(nombre);
  if (bytes > MAX_ARCHIVO_MB * 1024 * 1024) return { ok: false, error: `El archivo pesa más de ${MAX_ARCHIVO_MB} MB.` };
  const admin = createAdminClient();

  if (destino === "portada") {
    const mime = IMAGENES[ext];
    if (!mime) return { ok: false, error: "La imagen debe ser JPG, PNG o WEBP." };
    if (bytes > 5 * 1024 * 1024) return { ok: false, error: "La imagen pesa más de 5 MB." };
    const path = `${PREFIJO_PORTADA}/${crypto.randomUUID()}-${Date.now()}.${ext === "jpeg" ? "jpg" : ext}`;
    const { data, error } = await admin.storage.from(BUCKET_PORTADAS).createSignedUploadUrl(path);
    if (error || !data) return { ok: false, error: "No se pudo preparar la subida de la imagen." };
    return { ok: true, path, token: data.token, mime };
  }

  const mime = MIME_POR_EXTENSION[ext];
  if (!mime || !formatoDeExtension(ext)) return { ok: false, error: "El archivo debe ser PDF, Word, Excel (o CSV) o de texto." };
  const opciones = { public: false, fileSizeLimit: MAX_ARCHIVO_MB * 1024 * 1024, allowedMimeTypes: Object.values(MIME_POR_EXTENSION) };
  const { error: errBucket } = await admin.storage.createBucket(BUCKET_ARCHIVOS, opciones);
  if (errBucket) await admin.storage.updateBucket(BUCKET_ARCHIVOS, opciones);
  const path = `${crypto.randomUUID()}-${Date.now()}.${ext}`;
  const { data, error } = await admin.storage.from(BUCKET_ARCHIVOS).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "No se pudo preparar la subida del archivo." };
  return { ok: true, path, token: data.token, mime };
}

export async function direccionPortadaRecurso(path: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  await requireAdmin();
  if (!path.startsWith(`${PREFIJO_PORTADA}/`) || path.includes("..")) return { ok: false, error: "Archivo no válido." };
  return { ok: true, url: createAdminClient().storage.from(BUCKET_PORTADAS).getPublicUrl(path).data.publicUrl };
}
