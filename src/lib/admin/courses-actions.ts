"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { requireAdmin } from "./guard";
import { urlSegura } from "@/lib/cursos/recursos";
import { NOTA_MINIMA } from "@/lib/cursos/pasos";
import { canonico, copiaDePaso, copiaDeUnidad, planDePublicacion, bloquesPublicos, type CursoDoc, type PasoDoc, type UnidadDoc } from "@/lib/cursos/doc";
import { leerBloques, problemaDelPaso, MAX_PASOS_POR_SECCION, type BloqueDoc, type PreguntaDoc } from "@/lib/cursos/bloques";
import { pasosDeUnidadAntigua } from "@/lib/cursos/antiguo";
import { asegurarPasos } from "@/lib/cursos/convertir";
import { limpiarTextoRico } from "@/lib/cursos/limpiar";
import { calificarRespuestas, type ResultadoCuestionario } from "@/lib/cursos/calificar";
import { REGLAS_SUBIDA, TIPOS_SUBIDA, type DestinoArchivo } from "@/lib/cursos/subidas";

const BUCKET_CURSOS = "cursos";
const ES_ID = /^[0-9a-f-]{36}$/i;

// ---------- Lista de cursos ----------
export type CursoAdmin = {
  id: string;
  title: string;
  description: string;
  topic: string;
  thumbnailUrl: string | null;
  published: boolean;
  position: number;
  unidades: number;
  pasos: number;
};

export async function getAdminCursos(): Promise<CursoAdmin[]> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: cursos } = await supabase
    .from("courses")
    .select("id, title, description, topic, thumbnail_url, welcome_image_url, published, position")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  const ids = (cursos ?? []).map((c) => c.id as string);
  if (ids.length === 0) return [];
  await asegurarPasos(ids);

  const { data: unidades } = await supabase.from("course_lessons").select("id, course_id").in("course_id", ids);
  const unidadIds = (unidades ?? []).map((u) => u.id as string);
  const { data: pasos } = unidadIds.length ? await supabase.from("course_steps").select("id, lesson_id").in("lesson_id", unidadIds) : { data: [] as { id: string; lesson_id: string }[] };
  const cursoDe = new Map((unidades ?? []).map((u) => [u.id as string, u.course_id as string]));
  const nPasos = new Map<string, number>();
  for (const p of pasos ?? []) {
    const c = cursoDe.get(p.lesson_id as string);
    if (c) nPasos.set(c, (nPasos.get(c) ?? 0) + 1);
  }

  return (cursos ?? []).map((c) => ({
    id: c.id as string,
    title: c.title as string,
    description: c.description as string,
    topic: c.topic as string,
    thumbnailUrl: ((c.thumbnail_url ?? c.welcome_image_url) as string | null) ?? null,
    published: c.published as boolean,
    position: c.position as number,
    unidades: (unidades ?? []).filter((u) => u.course_id === c.id).length,
    pasos: nPasos.get(c.id as string) ?? 0,
  }));
}

function refrescar(cursoId?: string) {
  revalidatePath("/admin/cursos");
  if (cursoId) revalidatePath(`/admin/cursos/${cursoId}`);
  revalidatePath("/cursos");
  if (cursoId) revalidatePath(`/cursos/${cursoId}`, "layout");
  revalidatePath("/", "layout");
}

export type Resultado = { ok: true } | { ok: false; error: string };
const fallo = (error: string): Resultado => ({ ok: false, error });

// ---------- Cursos ----------
export async function guardarCurso(formData: FormData): Promise<Resultado & { id?: string }> {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const topic = String(formData.get("topic") ?? "").trim();
  if (!title) return fallo("Escribe el nombre del curso.");
  if (!description) return fallo("Escribe una descripción corta.");
  if (!topic) return fallo("Escribe el tema o la categoría del curso.");

  if (id) {
    const { error } = await supabase.from("courses").update({ title, description, topic }).eq("id", id);
    if (error) return fallo("No se pudo guardar el curso.");
    refrescar(id);
    return { ok: true, id };
  }

  const { data: ultimo } = await supabase.from("courses").select("position").order("position", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase
    .from("courses")
    .insert({ title, description, topic, published: false, position: (ultimo?.position ?? 0) + 1 })
    .select("id")
    .single();
  if (error || !data) return fallo("No se pudo crear el curso.");
  refrescar(data.id);
  return { ok: true, id: data.id };
}

export async function eliminarCurso(formData: FormData): Promise<Resultado> {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  if (!id) return fallo("Falta el curso.");
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) return fallo("No se pudo eliminar el curso.");
  refrescar(id);
  return { ok: true };
}

// ---------- Imágenes y archivos del curso ----------
// Los archivos suben directo desde el navegador a un enlace firmado de un solo uso (así no hay
// límite de tamaño de la acción del servidor); después se guarda su dirección pública.
export async function prepararSubidaCurso(
  cursoId: string,
  destino: DestinoArchivo,
  tipo: string
): Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }> {
  await requireAdmin();
  const regla = REGLAS_SUBIDA[destino];
  if (!regla) return { ok: false, error: "Archivo no válido." };
  const extension = regla.tipos[tipo];
  if (!extension) return { ok: false, error: regla.mal };
  if (!ES_ID.test(cursoId)) return { ok: false, error: "Falta el curso." };

  const admin = createAdminClient();
  // El bucket público se crea la primera vez; después solo se actualizan sus límites y los tipos que acepta.
  const opciones = { public: true, fileSizeLimit: 50 * 1024 * 1024, allowedMimeTypes: Object.keys(TIPOS_SUBIDA) };
  const { error: errBucket } = await admin.storage.createBucket(BUCKET_CURSOS, opciones);
  if (errBucket) await admin.storage.updateBucket(BUCKET_CURSOS, opciones);
  const path = `${destino}/${cursoId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const { data, error } = await admin.storage.from(BUCKET_CURSOS).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "No se pudo preparar la subida del archivo." };
  return { ok: true, path, token: data.token };
}

// Devuelve la dirección pública de un archivo recién subido.
export async function direccionArchivoCurso(cursoId: string, path: string): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  await requireAdmin();
  const propio = (Object.keys(REGLAS_SUBIDA) as DestinoArchivo[]).some((d) => path.startsWith(`${d}/${cursoId}-`));
  if (!ES_ID.test(cursoId) || !propio) return { ok: false, error: "Archivo no válido." };
  return { ok: true, url: createAdminClient().storage.from(BUCKET_CURSOS).getPublicUrl(path).data.publicUrl };
}

// ---------- Leer el curso publicado como documento ----------
type FilaPaso = { id: string; lesson_id: string; title: string; position: number; blocks: unknown };
type FilaPregunta = { id: string; step_id: string | null; question: string; options: string[]; correct_index: number; explanation: string | null; position: number };

function armarPregunta(q: FilaPregunta): PreguntaDoc {
  return { id: q.id, question: q.question, options: q.options, correctIndex: q.correct_index, explanation: q.explanation ?? "" };
}

// Lo que ven las personas hoy (las secciones con sus pasos, bloques y preguntas).
async function docVivo(cursoId: string): Promise<{ published: boolean; doc: CursoDoc } | null> {
  await asegurarPasos([cursoId]);
  const supabase = await createClient();
  const { data: c } = await supabase.from("courses").select("id, title, description, topic, thumbnail_url, welcome_image_url, published").eq("id", cursoId).maybeSingle();
  if (!c) return null;

  const { data: unidades } = await supabase.from("course_lessons").select("id, title, description, duration_minutes, position").eq("course_id", cursoId).order("position", { ascending: true });
  const ids = (unidades ?? []).map((u) => u.id as string);
  const { data: pasos } = ids.length ? await supabase.from("course_steps").select("id, lesson_id, title, position, blocks").in("lesson_id", ids).order("position", { ascending: true }) : { data: [] as FilaPaso[] };
  const pasoIds = (pasos ?? []).map((p) => p.id as string);
  const { data: preguntas } = pasoIds.length
    ? await supabase.from("course_quiz_questions").select("id, step_id, question, options, correct_index, explanation, position").in("step_id", pasoIds).order("position", { ascending: true }).order("created_at", { ascending: true })
    : { data: [] as FilaPregunta[] };

  const doc: CursoDoc = {
    title: c.title as string,
    description: c.description as string,
    topic: c.topic as string,
    thumbnailUrl: ((c.thumbnail_url ?? c.welcome_image_url) as string | null) ?? null,
    unidades: (unidades ?? []).map((u) => ({
      id: u.id as string,
      title: u.title as string,
      description: (u.description as string | null) ?? "",
      durationMinutes: u.duration_minutes as number,
      pasos: (pasos ?? [])
        .filter((p) => p.lesson_id === u.id)
        .map((p): PasoDoc => {
          const bloques = leerBloques(p.blocks, { estricto: false, limpiarHtml: limpiarTextoRico }).map((b): BloqueDoc => (b.tipo === "quiz" ? { ...b, preguntas: ((preguntas ?? []) as FilaPregunta[]).filter((q) => q.step_id === p.id).map(armarPregunta) } : b));
          return { id: p.id as string, title: p.title as string, bloques };
        }),
    })),
  };
  return { published: c.published as boolean, doc: canonico(doc) };
}

// ---------- Borrador: leerlo y revisarlo ----------
// El borrador puede estar guardado con el formato anterior (pasos fijos): se convierte al leerlo.
function aFormatoNuevo(raw: unknown): unknown {
  const d = raw as { unidades?: unknown[]; welcomeImageUrl?: string | null; welcomeText?: string } | null;
  if (!d || !Array.isArray(d.unidades)) return raw;
  const unidades = d.unidades.map((x, i) => {
    const u = x as Record<string, unknown>;
    if (Array.isArray(u?.pasos)) return u;
    const recursos = (Array.isArray(u?.recursos) ? u.recursos : []) as { id: string; kind: string; step: string | null; title: string; url: string; description: string }[];
    const preguntas = (Array.isArray(u?.preguntas) ? u.preguntas : []) as { id: string; question: string; options: string[]; correctIndex: number }[];
    const pasos = pasosDeUnidadAntigua(
      {
        recursos: recursos.map((r) => ({ id: String(r?.id ?? ""), kind: String(r?.kind ?? ""), step: typeof r?.step === "string" ? r.step : null, title: String(r?.title ?? ""), url: String(r?.url ?? ""), description: String(r?.description ?? "") })),
        explanationHtml: typeof u?.explanationHtml === "string" ? u.explanationHtml : "",
        preguntas: preguntas.map((q) => ({ id: String(q?.id ?? ""), question: String(q?.question ?? ""), options: Array.isArray(q?.options) ? q.options.map(String) : [], correctIndex: Number(q?.correctIndex) })),
        bienvenida: i === 0 ? { imagen: d.welcomeImageUrl ?? null, texto: d.welcomeText ?? "" } : null,
      },
      () => crypto.randomUUID()
    );
    return { id: u?.id, title: u?.title, description: u?.description, durationMinutes: u?.durationMinutes, pasos };
  });
  return { ...d, unidades };
}

// Revisa el borrador que llega del navegador y lo deja limpio. Nunca se confía en lo que llega.
// Para guardar un borrador basta con que tenga forma de curso: lo que falte se avisa al publicar.
function validarDoc(entrada: unknown): { doc: CursoDoc } | { error: string } {
  const d = aFormatoNuevo(entrada) as Partial<CursoDoc> | null;
  if (!d || typeof d !== "object" || !Array.isArray(d.unidades)) return { error: "El borrador no es válido." };
  const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  if (d.unidades.length > 60) return { error: "Hay demasiadas secciones (máximo 60)." };

  const vistos = new Set<string>();
  const nuevoId = (v: unknown) => {
    if (typeof v !== "string" || !ES_ID.test(v) || vistos.has(v)) return null;
    vistos.add(v);
    return v;
  };

  const unidades: UnidadDoc[] = [];
  for (const [i, u] of d.unidades.entries()) {
    const uid = nuevoId(u?.id);
    if (!uid) return { error: `La sección ${i + 1} no es válida.` };
    const titulo = txt(u.title, 300);
    if (!titulo) return { error: `Escribe el nombre de la sección ${i + 1}.` };
    if ((Array.isArray(u.pasos) ? u.pasos.length : 0) > MAX_PASOS_POR_SECCION) return { error: `La sección ${i + 1} tiene demasiados pasos (máximo ${MAX_PASOS_POR_SECCION}).` };

    const pasos: PasoDoc[] = [];
    for (const [k, p] of (Array.isArray(u.pasos) ? u.pasos : []).entries()) {
      const pid = nuevoId(p?.id);
      if (!pid) return { error: `El paso ${k + 1} de la sección ${i + 1} no es válido.` };
      const bloques = leerBloques(p.bloques, { estricto: false, limpiarHtml: limpiarTextoRico });
      for (const b of bloques) {
        if (!nuevoId(b.id)) return { error: `Hay un bloque repetido en el paso «${txt(p.title, 60)}».` };
        if (b.tipo === "quiz") for (const q of b.preguntas) if (!nuevoId(q.id)) return { error: `Hay una pregunta repetida en el paso «${txt(p.title, 60)}».` };
      }
      pasos.push({ id: pid, title: txt(p.title, 300), bloques });
    }

    unidades.push({
      id: uid,
      title: titulo,
      description: txt(u.description, 800),
      durationMinutes: Math.max(0, Math.min(10000, Math.round(Number(u.durationMinutes)) || 0)),
      pasos,
    });
  }

  const title = txt(d.title, 200);
  const description = txt(d.description, 1000);
  const topic = txt(d.topic, 100);
  if (!title) return { error: "Escribe el nombre del curso (en «Datos del curso»)." };
  if (!description) return { error: "Escribe la descripción corta del curso (en «Datos del curso»)." };
  if (!topic) return { error: "Escribe el tema o la categoría del curso (en «Datos del curso»)." };
  const miniatura = typeof d.thumbnailUrl === "string" && d.thumbnailUrl.trim() ? urlSegura(d.thumbnailUrl) : null;

  return { doc: canonico({ title, description, topic, thumbnailUrl: miniatura, unidades }) };
}

// Qué falta para publicar (null si todo está bien).
function problemaDeCurso(doc: CursoDoc): string | null {
  if (doc.unidades.length === 0) return "Agrega al menos una sección antes de publicar.";
  for (const [i, u] of doc.unidades.entries()) {
    for (const p of u.pasos) {
      const m = problemaDelPaso(p);
      if (m) return `Sección ${i + 1} · ${m}`;
    }
  }
  return doc.unidades.some((u) => u.pasos.some((p) => p.bloques.length > 0)) ? null : "Carga algún contenido (un texto, un video, un cuestionario…) antes de publicar.";
}

export type EditorCurso = { id: string; published: boolean; live: CursoDoc; draft: CursoDoc | null; falta?: boolean };

// Lo que necesita la pantalla del curso: lo publicado hoy y el borrador guardado (si hay uno).
export async function getEditorCurso(id: string): Promise<EditorCurso | null> {
  await requireAdmin();
  if (!ES_ID.test(id)) return null;
  const supabase = await createClient();
  const { error: eTabla } = await supabase.from("course_steps").select("id").limit(1);
  if (eTabla) {
    // Falta correr la migración 35: se avisa en pantalla (sin ella no existe la tabla de pasos).
    const { data: c } = await supabase.from("courses").select("id, published").eq("id", id).maybeSingle();
    if (!c) return null;
    const vacio: CursoDoc = { title: "", description: "", topic: "", thumbnailUrl: null, unidades: [] };
    return { id, published: c.published as boolean, live: vacio, draft: null, falta: true };
  }
  const vivo = await docVivo(id);
  if (!vivo) return null;
  const { data } = await supabase.from("course_drafts").select("doc").eq("course_id", id).maybeSingle();
  const borrador = data?.doc ? validarDoc(data.doc) : null;
  return { id, published: vivo.published, live: vivo.doc, draft: borrador && "doc" in borrador ? borrador.doc : null };
}

export async function guardarBorrador(cursoId: string, raw: unknown): Promise<{ ok: true; doc: CursoDoc } | { ok: false; error: string }> {
  const { user } = await requireAdmin();
  if (!ES_ID.test(cursoId)) return { ok: false, error: "Falta el curso." };
  const v = validarDoc(raw);
  if ("error" in v) return { ok: false, error: v.error };
  const supabase = await createClient();
  const { error } = await supabase.from("course_drafts").upsert({ course_id: cursoId, doc: v.doc, updated_at: new Date().toISOString(), updated_by: user.id }, { onConflict: "course_id" });
  if (error) return { ok: false, error: "No se pudo guardar el borrador." };
  revalidatePath(`/admin/cursos/${cursoId}`);
  return { ok: true, doc: v.doc };
}

// Lo que se manda en una sola consulta no pasa de cierto número de ids (las direcciones tienen límite de largo).
async function porLotes<T>(lista: T[], accion: (lote: T[]) => PromiseLike<{ error: unknown }>): Promise<boolean> {
  for (let i = 0; i < lista.length; i += 50) {
    const { error } = await accion(lista.slice(i, i + 50));
    if (error) return false;
  }
  return true;
}

// Copia el borrador a las tablas que ven las personas y deja el curso publicado.
export async function publicarCambios(cursoId: string): Promise<{ ok: true; doc: CursoDoc } | { ok: false; error: string }> {
  await requireAdmin();
  if (!ES_ID.test(cursoId)) return { ok: false, error: "Falta el curso." };
  const supabase = await createClient();

  const vivo = await docVivo(cursoId);
  if (!vivo) return { ok: false, error: "No se encontró el curso." };

  const { data: fila } = await supabase.from("course_drafts").select("doc").eq("course_id", cursoId).maybeSingle();
  let doc: CursoDoc = vivo.doc;
  if (fila?.doc) {
    const v = validarDoc(fila.doc);
    if ("error" in v) return { ok: false, error: v.error };
    doc = v.doc;
  }

  const problema = problemaDeCurso(doc);
  if (problema) return { ok: false, error: problema };

  const fallo2 = (m: string) => ({ ok: false as const, error: m });
  // Lo que ven las personas hoy: solo se escribe lo que cambió respecto a eso.
  const plan = planDePublicacion(vivo.doc, doc);

  // 1. Datos del curso (si no cambiaron y ya estaba publicado, no se toca)
  if (!vivo.published || plan.datosDelCursoCambian) {
    const { error } = await supabase.from("courses").update({ title: doc.title, description: doc.description, topic: doc.topic, thumbnail_url: doc.thumbnailUrl, published: true }).eq("id", cursoId);
    if (error) return fallo2("No se pudieron publicar los datos del curso.");
  }

  // 2. Secciones nuevas o cambiadas (antes que los pasos, que dependen de ellas)
  if (plan.escribirUnidades.length > 0) {
    const { error } = await supabase.from("course_lessons").upsert(
      plan.escribirUnidades.map(({ u, i }) => ({ id: u.id, course_id: cursoId, title: u.title, description: u.description, duration_minutes: u.durationMinutes, position: i + 1, steps_ready: true })),
      { onConflict: "id" }
    );
    if (error) return fallo2("No se pudieron publicar las secciones.");
  }

  // 3. Pasos nuevos, cambiados o movidos (con los bloques ya limpios; el cuestionario va solo con sus ajustes)
  if (plan.escribirPasos.length > 0) {
    const { error } = await supabase.from("course_steps").upsert(
      plan.escribirPasos.map(({ paso, unidadId, i }) => ({
        id: paso.id,
        lesson_id: unidadId,
        title: paso.title,
        position: i + 1,
        blocks: bloquesPublicos(leerBloques(paso.bloques, { estricto: true, limpiarHtml: limpiarTextoRico })),
      })),
      { onConflict: "id" }
    );
    if (error) return fallo2("No se pudieron publicar los pasos.");
  }

  // 4. Preguntas (aquí viven las respuestas correctas: las personas no pueden leer esta tabla)
  if (plan.borrarPreguntas.length > 0 && !(await porLotes(plan.borrarPreguntas, (l) => supabase.from("course_quiz_questions").delete().in("id", l)))) return fallo2("No se pudieron quitar las preguntas eliminadas.");
  if (plan.escribirPreguntas.length > 0) {
    const { error } = await supabase.from("course_quiz_questions").upsert(
      plan.escribirPreguntas.map(({ q, pasoId, unidadId, i }) => ({ id: q.id, lesson_id: unidadId, step_id: pasoId, question: q.question, options: q.options, correct_index: q.correctIndex, explanation: q.explanation, position: i + 1 })),
      { onConflict: "id" }
    );
    if (error) return fallo2("No se pudieron publicar las preguntas.");
  }

  // 5. Lo que ya no está (después de mover lo que cambió de sección, para que nada se pierda por el camino)
  if (plan.borrarPasos.length > 0 && !(await porLotes(plan.borrarPasos, (l) => supabase.from("course_steps").delete().in("id", l)))) return fallo2("No se pudieron quitar los pasos eliminados.");
  if (plan.borrarUnidades.length > 0 && !(await porLotes(plan.borrarUnidades, (l) => supabase.from("course_lessons").delete().in("id", l)))) return fallo2("No se pudieron quitar las secciones eliminadas.");

  // Ya no hay diferencias: el borrador se descarta (lo publicado es la versión vigente).
  await supabase.from("course_drafts").delete().eq("course_id", cursoId);
  refrescar(cursoId);
  return { ok: true, doc };
}

// Quita el curso de la vista de las personas (el contenido y el borrador se conservan).
export async function despublicarCurso(cursoId: string): Promise<Resultado> {
  await requireAdmin();
  if (!ES_ID.test(cursoId)) return fallo("Falta el curso.");
  const supabase = await createClient();
  const { error } = await supabase.from("courses").update({ published: false }).eq("id", cursoId);
  if (error) return fallo("No se pudo quitar el curso de lo publicado.");
  refrescar(cursoId);
  return { ok: true };
}

// Tira el borrador y vuelve a lo que ven las personas hoy. Devuelve esa versión.
export async function descartarBorrador(cursoId: string): Promise<{ ok: true; doc: CursoDoc } | { ok: false; error: string }> {
  await requireAdmin();
  if (!ES_ID.test(cursoId)) return { ok: false, error: "Falta el curso." };
  const vivo = await docVivo(cursoId);
  if (!vivo) return { ok: false, error: "No se encontró el curso." };
  const { error } = await (await createClient()).from("course_drafts").delete().eq("course_id", cursoId);
  if (error) return { ok: false, error: "No se pudo volver a lo publicado." };
  revalidatePath(`/admin/cursos/${cursoId}`);
  return { ok: true, doc: vivo.doc };
}

// Lo último guardado de un curso: su borrador si lo tiene, si no lo publicado.
async function docDeCurso(cursoId: string): Promise<CursoDoc | null> {
  const vivo = await docVivo(cursoId);
  if (!vivo) return null;
  const { data } = await (await createClient()).from("course_drafts").select("doc").eq("course_id", cursoId).maybeSingle();
  const b = data?.doc ? validarDoc(data.doc) : null;
  return b && "doc" in b ? b.doc : vivo.doc;
}

// ---------- Importar pasos y secciones de otro curso (o del mismo) ----------
// Es una copia con ids nuevos (los archivos subidos se comparten: la copia apunta a los mismos).
export type CursoImportable = { id: string; title: string; unidades: { id: string; title: string; pasos: { id: string; title: string; bloques: number }[] }[] };

export async function listarCursosImportables(): Promise<CursoImportable[]> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: cursos } = await supabase.from("courses").select("id, title").order("position", { ascending: true }).order("created_at", { ascending: true });
  const salida: CursoImportable[] = [];
  for (const c of cursos ?? []) {
    const doc = await docDeCurso(c.id as string);
    if (!doc || doc.unidades.length === 0) continue;
    salida.push({ id: c.id as string, title: c.title as string, unidades: doc.unidades.map((u) => ({ id: u.id, title: u.title, pasos: u.pasos.map((p) => ({ id: p.id, title: p.title || "Paso sin nombre", bloques: p.bloques.length })) })) });
  }
  return salida;
}

// Las actividades pertenecen a su curso: al cambiar de curso, el bloque de actividad queda sin elegir.
function sinActividadesAjenas<T extends PasoDoc>(p: T, mismoCurso: boolean): T {
  return mismoCurso ? p : { ...p, bloques: p.bloques.map((b) => (b.tipo === "actividad" ? { ...b, actividadId: null } : b)) };
}

export async function traerParaImportar(
  origenId: string,
  destinoId: string,
  elegido: { unidadIds?: string[]; pasoIds?: string[] }
): Promise<{ ok: true; unidades: UnidadDoc[]; pasos: PasoDoc[] } | { ok: false; error: string }> {
  await requireAdmin();
  const unidadIds = elegido.unidadIds ?? [];
  const pasoIds = elegido.pasoIds ?? [];
  if (!ES_ID.test(origenId) || !ES_ID.test(destinoId) || unidadIds.length + pasoIds.length === 0 || unidadIds.length + pasoIds.length > 200 || [...unidadIds, ...pasoIds].some((x) => !ES_ID.test(x))) {
    return { ok: false, error: "Elige lo que quieres traer." };
  }
  const doc = await docDeCurso(origenId);
  if (!doc) return { ok: false, error: "No se encontró ese curso." };
  const mismo = origenId === destinoId;
  const unidades = doc.unidades
    .filter((u) => unidadIds.includes(u.id))
    .map((u) => {
      const c = copiaDeUnidad(u);
      return { ...c, pasos: c.pasos.map((p) => sinActividadesAjenas(p, mismo)) };
    });
  const pasos = doc.unidades
    .flatMap((u) => u.pasos)
    .filter((p) => pasoIds.includes(p.id))
    .map((p) => sinActividadesAjenas(copiaDePaso(p), mismo));
  if (unidades.length + pasos.length === 0) return { ok: false, error: "No se encontró lo que elegiste." };
  return { ok: true, unidades, pasos };
}

// ---------- Vista previa ----------
// La vista previa deja probar el cuestionario con las respuestas del borrador. No guarda ningún intento.
export async function calificarVistaPrevia(cursoId: string, indice: number, pasoId: string, respuestas: Record<string, number>): Promise<ResultadoCuestionario> {
  await requireAdmin();
  if (!ES_ID.test(cursoId)) return { ok: false, error: "Falta el curso." };
  const doc = await docDeCurso(cursoId);
  const paso = doc?.unidades[indice]?.pasos.find((p) => p.id === pasoId);
  const quiz = paso?.bloques.find((b) => b.tipo === "quiz");
  if (!quiz || quiz.tipo !== "quiz") return { ok: false, error: "Este paso no tiene cuestionario." };
  return calificarRespuestas(quiz.preguntas, respuestas, quiz.minimo || NOTA_MINIMA, quiz.mostrar);
}

// En la vista previa «terminar la unidad» no guarda nada.
export async function completarVistaPrevia(): Promise<void> {
  await requireAdmin();
}

// El documento que se ve en la vista previa (borrador, o lo publicado).
export async function getDocVistaPrevia(cursoId: string): Promise<{ titulo: string; published: boolean; doc: CursoDoc } | null> {
  await requireAdmin();
  if (!ES_ID.test(cursoId)) return null;
  const vivo = await docVivo(cursoId);
  if (!vivo) return null;
  const doc = await docDeCurso(cursoId);
  return doc ? { titulo: vivo.doc.title, published: vivo.published, doc } : null;
}
