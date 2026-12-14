"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "./guard";
import { limpiarCriterios, notaMaxima, type ActividadAdmin, type Criterio, type Evaluacion, type TipoActividad } from "@/lib/actividades-tipos";
import { guardarCalificacion } from "@/lib/calificacion";
import { emitirCertificado } from "@/lib/certificados";
import { iaDisponible } from "@/lib/gemini";

const ES_ID = /^[0-9a-f-]{36}$/i;
const TABLA_FALTA = new Set(["PGRST205", "PGRST200", "42P01"]);

// ---------- Actividades de un curso (editor del curso, pestaña «Actividades») ----------
export async function getActividadesAdmin(cursoId: string): Promise<{ items: ActividadAdmin[]; falta: boolean; ia: boolean; error?: string }> {
  await requireAdmin();
  if (!ES_ID.test(cursoId)) return { items: [], falta: false, ia: false, error: "Falta el curso." };
  const admin = createAdminClient();
  const { data, error } = await admin.from("course_activities").select("id, title, tipo, consigna, criterios, nota_aprobacion, max_intentos, usa_ia, activa, position").eq("course_id", cursoId).order("position", { ascending: true }).order("created_at", { ascending: true });
  if (error) return { items: [], falta: TABLA_FALTA.has(error.code ?? ""), ia: iaDisponible(), error: error.message };

  const ids = (data ?? []).map((a) => a.id as string);
  const { data: pend } = ids.length ? await admin.from("course_submissions").select("activity_id").eq("estado", "en_revision").in("activity_id", ids) : { data: [] };
  const items = (data ?? []).map((a) => ({
    id: a.id as string,
    title: a.title as string,
    tipo: a.tipo as TipoActividad,
    consigna: (a.consigna as string) ?? "",
    criterios: (a.criterios as Criterio[]) ?? [],
    notaAprobacion: a.nota_aprobacion as number,
    maxIntentos: a.max_intentos as number,
    usaIa: !!a.usa_ia,
    activa: !!a.activa,
    position: a.position as number,
    porCalificar: (pend ?? []).filter((p) => p.activity_id === a.id).length,
  }));
  return { items, falta: false, ia: iaDisponible() };
}

export type ResultadoSimple = { ok: true } | { ok: false; error: string };

export async function guardarActividad(cursoId: string, f: { id?: string; title: string; tipo: string; consigna: string; criterios: unknown; notaAprobacion: number; maxIntentos: number; usaIa: boolean; activa: boolean }): Promise<ResultadoSimple> {
  await requireAdmin();
  if (!ES_ID.test(cursoId) || (f.id && !ES_ID.test(f.id))) return { ok: false, error: "Datos no válidos." };
  const title = String(f.title ?? "").trim().slice(0, 200);
  if (!title) return { ok: false, error: "Escribe el nombre de la actividad." };
  if (f.tipo !== "documento" && f.tipo !== "video") return { ok: false, error: "Elige si se entrega un documento o un video." };
  const criterios = limpiarCriterios(f.criterios);
  if (typeof criterios === "string") return { ok: false, error: criterios };
  const nota = Math.round(Number(f.notaAprobacion));
  if (!Number.isFinite(nota) || nota < 1 || nota > notaMaxima(criterios)) return { ok: false, error: `La nota para aprobar debe estar entre 1 y ${notaMaxima(criterios)}.` };
  const intentos = Math.round(Number(f.maxIntentos));
  if (!Number.isFinite(intentos) || intentos < 0 || intentos > 20) return { ok: false, error: "Los intentos van de 0 (sin límite) a 20." };

  const fila = { title, tipo: f.tipo, consigna: String(f.consigna ?? "").trim().slice(0, 4000), criterios, nota_aprobacion: nota, max_intentos: intentos, usa_ia: f.tipo === "documento" && !!f.usaIa, activa: !!f.activa };
  const admin = createAdminClient();
  if (f.id) {
    const { error } = await admin.from("course_activities").update(fila).eq("id", f.id).eq("course_id", cursoId);
    if (error) return { ok: false, error: "No se pudo guardar la actividad." };
  } else {
    const { data: ultima } = await admin.from("course_activities").select("position").eq("course_id", cursoId).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await admin.from("course_activities").insert({ ...fila, course_id: cursoId, position: (ultima?.position ?? 0) + 1 });
    if (error) return { ok: false, error: "No se pudo crear la actividad." };
  }
  revalidatePath(`/formacion/${cursoId}`);
  return { ok: true };
}

export async function eliminarActividad(cursoId: string, id: string): Promise<ResultadoSimple> {
  await requireAdmin();
  if (!ES_ID.test(cursoId) || !ES_ID.test(id)) return { ok: false, error: "Datos no válidos." };
  const admin = createAdminClient();
  // Los archivos entregados de esta actividad también se borran del almacenamiento.
  const { data: entregas } = await admin.from("course_submissions").select("archivo_path").eq("activity_id", id).not("archivo_path", "is", null);
  const rutas = (entregas ?? []).map((e) => e.archivo_path as string);
  const { error } = await admin.from("course_activities").delete().eq("id", id).eq("course_id", cursoId);
  if (error) return { ok: false, error: "No se pudo eliminar la actividad." };
  if (rutas.length) await admin.storage.from("entregas").remove(rutas);
  revalidatePath(`/formacion/${cursoId}`);
  return { ok: true };
}

// ---------- Calificaciones (/admin/calificaciones) ----------
export type EntregaAdmin = {
  id: string;
  persona: string;
  correo: string;
  cursoId: string;
  cursoTitulo: string;
  actividadId: string;
  actividadTitulo: string;
  tipo: TipoActividad;
  criterios: Criterio[];
  notaAprobacion: number;
  intento: number;
  archivoNombre: string | null;
  enlace: string | null;
  estado: "en_revision" | "calificada";
  origen: "ia" | "manual" | null;
  puntaje: number | null;
  aprobada: boolean | null;
  evaluacion: Evaluacion | null;
  creada: string;
};

export async function getEntregasAdmin(): Promise<{ items: EntregaAdmin[]; falta: boolean; error?: string }> {
  await requireAdmin();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("course_submissions")
    .select("id, user_id, activity_id, intento, archivo_nombre, enlace, estado, origen, puntaje, aprobada, evaluacion, created_at")
    .order("created_at", { ascending: false })
    .limit(400);
  if (error) return { items: [], falta: TABLA_FALTA.has(error.code ?? ""), error: error.message };
  const filas = data ?? [];
  if (filas.length === 0) return { items: [], falta: false };

  const actIds = [...new Set(filas.map((f) => f.activity_id as string))];
  const userIds = [...new Set(filas.map((f) => f.user_id as string))];
  const { data: acts } = await admin.from("course_activities").select("id, course_id, title, tipo, criterios, nota_aprobacion").in("id", actIds);
  const cursoIds = [...new Set((acts ?? []).map((a) => a.course_id as string))];
  const [{ data: cursos }, { data: perfiles }, correos] = await Promise.all([
    cursoIds.length ? admin.from("courses").select("id, title").in("id", cursoIds) : Promise.resolve({ data: [] }),
    admin.from("profiles").select("id, full_name, last_name").in("id", userIds),
    Promise.all(userIds.map(async (id) => [id, (await admin.auth.admin.getUserById(id)).data.user?.email ?? ""] as const)),
  ]);
  const actDe = new Map((acts ?? []).map((a) => [a.id as string, a]));
  const cursoDe = new Map((cursos ?? []).map((c) => [c.id as string, c.title as string]));
  const perfilDe = new Map((perfiles ?? []).map((p) => [p.id as string, [p.full_name, p.last_name].filter(Boolean).join(" ")]));
  const correoDe = new Map(correos);

  const items: EntregaAdmin[] = filas.flatMap((f) => {
    const a = actDe.get(f.activity_id as string);
    if (!a) return [];
    return [
      {
        id: f.id as string,
        persona: perfilDe.get(f.user_id as string) || "Sin nombre",
        correo: correoDe.get(f.user_id as string) ?? "",
        cursoId: a.course_id as string,
        cursoTitulo: cursoDe.get(a.course_id as string) ?? "Curso",
        actividadId: a.id as string,
        actividadTitulo: a.title as string,
        tipo: a.tipo as TipoActividad,
        criterios: (a.criterios as Criterio[]) ?? [],
        notaAprobacion: a.nota_aprobacion as number,
        intento: f.intento as number,
        archivoNombre: (f.archivo_nombre as string | null) ?? null,
        enlace: (f.enlace as string | null) ?? null,
        estado: f.estado as EntregaAdmin["estado"],
        origen: (f.origen as EntregaAdmin["origen"]) ?? null,
        puntaje: (f.puntaje as number | null) ?? null,
        aprobada: (f.aprobada as boolean | null) ?? null,
        evaluacion: (f.evaluacion as Evaluacion | null) ?? null,
        creada: f.created_at as string,
      },
    ];
  });
  return { items, falta: false };
}

// Califica a mano (o ajusta la nota que puso la IA). Todas las notas deben ir de 1 a 5 y no puede faltar ningún criterio.
export async function calificarEntrega(id: string, notas: { nota: number; comentario: string }[], retroalimentacion: string): Promise<{ ok: true; puntaje: number; aprobada: boolean } | { ok: false; error: string }> {
  const { user } = await requireAdmin();
  if (!ES_ID.test(id)) return { ok: false, error: "Entrega no válida." };
  const admin = createAdminClient();
  const { data: e } = await admin.from("course_submissions").select("id, activity_id, evaluacion").eq("id", id).maybeSingle();
  if (!e) return { ok: false, error: "No se encontró la entrega." };
  const { data: a } = await admin.from("course_activities").select("criterios").eq("id", e.activity_id).maybeSingle();
  const criterios = (a?.criterios as Criterio[]) ?? [];
  if (!Array.isArray(notas) || notas.length !== criterios.length) return { ok: false, error: "Falta calificar algún criterio." };
  if (notas.some((n) => !Number.isInteger(n?.nota) || n.nota < 1 || n.nota > 5)) return { ok: false, error: "Cada nota debe ser un número entero de 1 a 5." };

  const previa = e.evaluacion as Evaluacion | null;
  const evaluacion: Evaluacion = {
    criterios: criterios.map((c, i) => ({ nombre: c.nombre, nota: notas[i].nota, comentario: String(notas[i].comentario ?? "").trim().slice(0, 600) })),
    // Si antes la calificó la IA, se conservan sus fortalezas y mejoras; el comentario general lo escribe quien ajusta.
    fortalezas: previa?.fortalezas ?? [],
    mejoras: previa?.mejoras ?? [],
    retroalimentacion: String(retroalimentacion ?? "").trim().slice(0, 1500),
  };
  const r = await guardarCalificacion(id, evaluacion, "manual", user.id);
  if (r.ok) revalidatePath("/admin/calificaciones");
  return r;
}

// Enlace de 60 segundos para abrir el documento que entregó una persona.
export async function urlEntrega(id: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  await requireAdmin();
  if (!ES_ID.test(id)) return { ok: false, error: "Entrega no válida." };
  const admin = createAdminClient();
  const { data } = await admin.from("course_submissions").select("archivo_path").eq("id", id).maybeSingle();
  if (!data?.archivo_path) return { ok: false, error: "Esta entrega no tiene un documento." };
  const { data: firmada, error } = await admin.storage.from("entregas").createSignedUrl(data.archivo_path as string, 60);
  if (error || !firmada) return { ok: false, error: "No se pudo abrir el documento." };
  return { ok: true, url: firmada.signedUrl };
}

// ---------- Certificados (/admin/certificados) ----------
export type CertificadoAdmin = { id: string; codigo: string; nombre: string; correo: string; cursoId: string; cursoTitulo: string; origen: "automatico" | "manual"; emitido: string };

export async function getCertificadosAdmin(): Promise<{ items: CertificadoAdmin[]; cursos: { id: string; titulo: string }[]; falta: boolean; error?: string }> {
  await requireAdmin();
  const admin = createAdminClient();
  const [{ data, error }, { data: cursos }] = await Promise.all([
    admin.from("certificates").select("id, user_id, course_id, codigo, nombre, curso_titulo, origen, emitido_at").order("emitido_at", { ascending: false }).limit(500),
    admin.from("courses").select("id, title").order("title"),
  ]);
  if (error) return { items: [], cursos: [], falta: TABLA_FALTA.has(error.code ?? ""), error: error.message };
  const filas = data ?? [];
  const userIds = [...new Set(filas.map((f) => f.user_id as string))];
  const correos = new Map(await Promise.all(userIds.map(async (id) => [id, (await admin.auth.admin.getUserById(id)).data.user?.email ?? ""] as const)));
  return {
    items: filas.map((f) => ({ id: f.id as string, codigo: f.codigo as string, nombre: f.nombre as string, correo: correos.get(f.user_id as string) ?? "", cursoId: f.course_id as string, cursoTitulo: f.curso_titulo as string, origen: f.origen as CertificadoAdmin["origen"], emitido: f.emitido_at as string })),
    cursos: (cursos ?? []).map((c) => ({ id: c.id as string, titulo: c.title as string })),
    falta: false,
  };
}

// Busca una cuenta por su correo exacto (la lista de cuentas está en el sistema de acceso, no en una tabla).
async function buscarPorCorreo(correo: string): Promise<string | null> {
  const admin = createAdminClient();
  const buscado = correo.trim().toLowerCase();
  for (let pagina = 1; pagina <= 20; pagina++) {
    const { data } = await admin.auth.admin.listUsers({ page: pagina, perPage: 200 });
    const usuarios = data && "users" in data ? data.users : [];
    const hallado = usuarios.find((u) => u.email?.toLowerCase() === buscado);
    if (hallado) return hallado.id;
    if (usuarios.length < 200) break;
  }
  return null;
}

export async function emitirCertificadoManual(cursoId: string, destino: { userId?: string; correo?: string }): Promise<{ ok: true; nuevo: boolean } | { ok: false; error: string }> {
  await requireAdmin();
  if (!ES_ID.test(cursoId)) return { ok: false, error: "Elige el curso." };
  let userId = destino.userId ?? "";
  if (!userId) {
    if (!destino.correo?.includes("@")) return { ok: false, error: "Escribe el correo de la persona." };
    userId = (await buscarPorCorreo(destino.correo)) ?? "";
    if (!userId) return { ok: false, error: "No hay ninguna cuenta con ese correo." };
  }
  if (!ES_ID.test(userId)) return { ok: false, error: "Persona no válida." };
  const r = await emitirCertificado(userId, cursoId, "manual");
  if (!r.ok) return r;
  revalidatePath("/admin/certificados");
  return { ok: true, nuevo: r.nuevo };
}

export async function revocarCertificado(id: string): Promise<ResultadoSimple> {
  await requireAdmin();
  if (!ES_ID.test(id)) return { ok: false, error: "Certificado no válido." };
  const { error } = await createAdminClient().from("certificates").delete().eq("id", id);
  if (error) return { ok: false, error: "No se pudo retirar el certificado." };
  revalidatePath("/admin/certificados");
  return { ok: true };
}
