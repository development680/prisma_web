"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { EXTENSIONES_ENTREGA, MAX_ENTREGA_MB, extensionDeEntrega, type Criterio } from "@/lib/actividades-tipos";
import { calificarConIa, iaDisponible } from "@/lib/gemini";
import { guardarCalificacion } from "@/lib/calificacion";
import { urlSegura } from "@/lib/recursos";

const ES_ID = /^[0-9a-f-]{36}$/i;
const BUCKET = "entregas";

type Actividad = { id: string; course_id: string; title: string; tipo: string; consigna: string; criterios: Criterio[]; max_intentos: number; usa_ia: boolean };

// Revisa que la persona pueda entregar esta actividad ahora: sesión, curso publicado, sin otra entrega en revisión,
// sin haberla aprobado y con intentos disponibles. Devuelve el número del intento que sigue.
async function puedeEntregar(actividadId: string): Promise<{ ok: true; userId: string; actividad: Actividad; intento: number } | { ok: false; error: string }> {
  if (!ES_ID.test(actividadId)) return { ok: false, error: "No se encontró la actividad." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Entra a tu cuenta para entregar la actividad." };

  // Con la llave de la persona: solo ve actividades activas de cursos publicados (política de la tabla).
  const { data: actividad } = await supabase.from("course_activities").select("id, course_id, title, tipo, consigna, criterios, max_intentos, usa_ia").eq("id", actividadId).eq("activa", true).maybeSingle();
  if (!actividad) return { ok: false, error: "No se encontró la actividad." };

  const { data: previas } = await supabase.from("course_submissions").select("intento, estado, aprobada").eq("activity_id", actividadId).eq("user_id", user.id);
  const lista = previas ?? [];
  if (lista.some((p) => p.aprobada)) return { ok: false, error: "Ya aprobaste esta actividad." };
  if (lista.some((p) => p.estado === "en_revision")) return { ok: false, error: "Tu entrega anterior sigue en revisión. Espera su calificación." };
  if (actividad.max_intentos > 0 && lista.length >= actividad.max_intentos) return { ok: false, error: "Ya usaste todos tus intentos." };
  return { ok: true, userId: user.id, actividad: actividad as Actividad, intento: lista.reduce((m, p) => Math.max(m, p.intento), 0) + 1 };
}

// Paso 1 de un documento: se reserva el lugar donde el navegador sube el archivo (directo a Storage, sin límite de la acción).
export async function prepararSubidaEntrega(actividadId: string, nombre: string, bytes: number): Promise<{ ok: true; path: string; token: string; mime: string } | { ok: false; error: string }> {
  const v = await puedeEntregar(actividadId);
  if (!v.ok) return v;
  if (v.actividad.tipo !== "documento") return { ok: false, error: "Esta actividad se entrega con un enlace de video." };
  const extension = extensionDeEntrega(nombre);
  const mime = EXTENSIONES_ENTREGA[extension];
  if (!mime) return { ok: false, error: "El documento debe ser un PDF o un Word (.docx)." };
  if (!(bytes > 0) || bytes > MAX_ENTREGA_MB * 1024 * 1024) return { ok: false, error: `El archivo pesa más de ${MAX_ENTREGA_MB} MB.` };

  const admin = createAdminClient();
  const opciones = { public: false, fileSizeLimit: MAX_ENTREGA_MB * 1024 * 1024, allowedMimeTypes: Object.values(EXTENSIONES_ENTREGA) };
  const { error: errBucket } = await admin.storage.createBucket(BUCKET, opciones);
  if (errBucket) await admin.storage.updateBucket(BUCKET, opciones);
  // La primera carpeta es el curso y la segunda la persona: así solo ella (y el equipo) llega a su archivo.
  const path = `${v.actividad.course_id}/${v.userId}/${crypto.randomUUID()}.${extension}`;
  const { data, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "No se pudo preparar la subida del archivo." };
  return { ok: true, path, token: data.token, mime };
}

export type ResultadoEntrega = { ok: true; calificada: boolean; aprobada: boolean | null; mensaje: string } | { ok: false; error: string };

// Paso 2: registra la entrega (documento ya subido, o enlace de video). Si la actividad usa IA y hay clave, la califica al instante.
export async function entregarActividad(actividadId: string, entrega: { path?: string; nombre?: string; enlace?: string }): Promise<ResultadoEntrega> {
  const v = await puedeEntregar(actividadId);
  if (!v.ok) return v;
  const admin = createAdminClient();
  const fila: Record<string, unknown> = { activity_id: actividadId, user_id: v.userId, intento: v.intento, estado: "en_revision" };

  let archivo: Buffer | null = null;
  if (v.actividad.tipo === "video") {
    const enlace = urlSegura(String(entrega.enlace ?? "").trim());
    if (!enlace) return { ok: false, error: "Pega el enlace completo del video (debe empezar con https://)." };
    fila.enlace = enlace;
  } else {
    const path = String(entrega.path ?? "");
    // Solo se acepta un archivo que este mismo servidor reservó para esta persona y este curso.
    if (!path.startsWith(`${v.actividad.course_id}/${v.userId}/`) || path.includes("..")) return { ok: false, error: "El archivo no es válido. Súbelo de nuevo." };
    const { data: blob, error } = await admin.storage.from(BUCKET).download(path);
    if (error || !blob) return { ok: false, error: "No se encontró el archivo subido. Súbelo de nuevo." };
    fila.archivo_path = path;
    fila.archivo_nombre = String(entrega.nombre ?? "documento").slice(0, 200);
    if (extensionDeEntrega(path) === "pdf") archivo = Buffer.from(await blob.arrayBuffer());
  }

  const { data: creada, error } = await admin.from("course_submissions").insert(fila).select("id").single();
  if (error || !creada) {
    // 23505: otra entrega se registró a la vez (la base solo deja una en revisión).
    return { ok: false, error: error?.code === "23505" ? "Tu entrega ya se registró. Recarga la página." : "No se pudo registrar tu entrega. Inténtalo de nuevo." };
  }
  revalidatePath(`/formacion/${v.actividad.course_id}`);

  if (v.actividad.usa_ia && archivo && iaDisponible()) {
    const evaluacion = await calificarConIa(archivo, { title: v.actividad.title, consigna: v.actividad.consigna, criterios: v.actividad.criterios });
    if (evaluacion) {
      const r = await guardarCalificacion(creada.id, evaluacion, "ia");
      if (r.ok) return { ok: true, calificada: true, aprobada: r.aprobada, mensaje: r.aprobada ? "¡Aprobaste la actividad!" : "Tu actividad ya tiene calificación." };
    }
  }
  return { ok: true, calificada: false, aprobada: null, mensaje: "Recibimos tu entrega. Una persona del equipo la revisará y te avisaremos en la campanita." };
}
