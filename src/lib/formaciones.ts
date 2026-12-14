import "server-only";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import { clasificarRecurso } from "@/lib/cursos/recursos";
import { getYoutubeEmbedUrl, getYoutubeVideoId } from "@/lib/youtube";
import { asegurarPasos } from "@/lib/cursos/convertir";
import { limpiarTextoRico } from "@/lib/cursos/limpiar";
import { ICONO_DE_PASO, bloqueTieneContenido, esArchivoDelCurso, leerBloques, tipoDeTipos, type BloqueDoc } from "@/lib/cursos/bloques";
import type { BloqueFacil, PasoFacil } from "@/lib/cursos/vista";

export type UnidadFacil = {
  id: string;
  title: string;
  description: string;
  minutos: number;
  estado: "hecha" | "siguiente" | "pendiente";
};

export type FormacionFacil = {
  id: string;
  title: string;
  description: string;
  topic: string;
  welcomeImageUrl: string | null;
  thumbnailUrl: string | null;
  welcomeText: string;
  unidades: UnidadFacil[];
  totalMinutos: number;
  hechas: number;
  pct: number;
  ultima: string | null; // cuándo terminó su última unidad (para "sigue donde ibas")
  creada: string; // cuándo se creó (para "Recién llegado" en el inicio)
};

const ES_ID = /^[0-9a-f-]{36}$/i;

// Las formaciones (cursos) publicadas y con al menos una unidad, con el avance real de la persona.
export async function getFormaciones(): Promise<FormacionFacil[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Solo los publicados: aunque la cuenta fuera de administración, aquí no se muestran borradores.
  const { data: cursos } = await supabase
    .from("courses")
    .select("id, title, description, topic, welcome_image_url, thumbnail_url, welcome_text, created_at")
    .eq("published", true)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  const ids = (cursos ?? []).map((c) => c.id);
  if (ids.length === 0) return [];

  const { data: unidades } = await supabase
    .from("course_lessons")
    .select("id, course_id, title, description, duration_minutes, position")
    .in("course_id", ids)
    .order("position", { ascending: true });

  const hechas = new Map<string, string>(); // unidad_id -> completed_at
  if (user && (unidades ?? []).length > 0) {
    const { data } = await supabase
      .from("lesson_progress")
      .select("lesson_id, completed_at")
      .eq("user_id", user.id)
      .in(
        "lesson_id",
        (unidades ?? []).map((u) => u.id),
      );
    (data ?? []).forEach((p) => hechas.set(p.lesson_id, p.completed_at));
  }

  return (cursos ?? [])
    .map((c) => {
      const suyas = (unidades ?? []).filter((u) => u.course_id === c.id);
      let siguienteAsignada = false;
      const lista: UnidadFacil[] = suyas.map((u) => {
        const base = { id: u.id, title: u.title, description: u.description ?? "", minutos: u.duration_minutes };
        if (hechas.has(u.id)) return { ...base, estado: "hecha" };
        if (!siguienteAsignada) {
          siguienteAsignada = true;
          return { ...base, estado: "siguiente" };
        }
        return { ...base, estado: "pendiente" };
      });
      const hechasN = lista.filter((u) => u.estado === "hecha").length;
      const fechas = suyas.map((u) => hechas.get(u.id)).filter((f): f is string => !!f).sort();
      return {
        id: c.id,
        title: c.title,
        description: c.description,
        topic: c.topic,
        welcomeImageUrl: c.welcome_image_url,
        thumbnailUrl: c.thumbnail_url,
        welcomeText: c.welcome_text ?? "",
        unidades: lista,
        totalMinutos: lista.reduce((s, u) => s + u.minutos, 0),
        hechas: hechasN,
        pct: lista.length > 0 ? Math.round((hechasN / lista.length) * 100) : 0,
        ultima: fechas.at(-1) ?? null,
        creada: c.created_at,
      };
    })
    .filter((f) => f.unidades.length > 0);
}

export async function getFormacion(id: string): Promise<FormacionFacil | null> {
  if (!ES_ID.test(id)) return null;
  return (await getFormaciones()).find((f) => f.id === id) ?? null;
}

// La formación que está cursando (empezada y sin terminar); si hay varias, la última que tocó.
export function formacionEnCurso(formaciones: FormacionFacil[]): FormacionFacil | null {
  const enCurso = formaciones.filter((f) => f.hechas > 0 && f.hechas < f.unidades.length);
  enCurso.sort((a, b) => (b.ultima ?? "").localeCompare(a.ultima ?? ""));
  return enCurso[0] ?? null;
}

export type UnidadDetalle = {
  formacion: FormacionFacil;
  unidad: UnidadFacil;
  indice: number;
  anterior: UnidadFacil | null;
  siguiente: UnidadFacil | null;
  pasos: PasoFacil[];
  aprobado: boolean; // true si la unidad no tiene cuestionarios o la persona ya los aprobó todos
};

type EstadoQuiz = { aprobado: boolean; mejor: number | null; usados: number };

function mezclar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// Cómo se muestra un bloque a la persona (null si no hay nada que mostrar). Las direcciones ya vienen revisadas.
function aBloqueFacil(
  b: BloqueDoc,
  ctx: { formacionId: string; preguntas: Map<string, { id: string; question: string; options: string[] }[]>; estados: Map<string, EstadoQuiz>; pasoId: string; actividades: Map<string, string> }
): BloqueFacil | null {
  if (b.tipo !== "quiz" && !bloqueTieneContenido(b)) return null;
  switch (b.tipo) {
    case "texto":
      return { id: b.id, tipo: "texto", html: b.html };
    case "imagen":
      return { id: b.id, tipo: "imagen", url: b.url, alt: b.alt, pie: b.pie };
    case "video": {
      const videoId = getYoutubeVideoId(b.url);
      const embed = getYoutubeEmbedUrl(b.url);
      return videoId && embed ? { id: b.id, tipo: "video", videoId, embed, titulo: b.titulo } : null;
    }
    case "audio":
      return { id: b.id, tipo: "audio", url: b.url, titulo: b.titulo };
    case "pdf": {
      if (esArchivoDelCurso(b.url)) return { id: b.id, tipo: "pdf", embed: b.descargar ? b.url : `${b.url}#toolbar=0&navpanes=0`, abrir: b.url, titulo: b.titulo, nombre: b.nombre, descargar: b.descargar };
      const vista = clasificarRecurso(b.url);
      return vista && vista.tipo === "drive" ? { id: b.id, tipo: "pdf", embed: vista.embed, abrir: vista.abrir, titulo: b.titulo, nombre: b.nombre, descargar: false } : null;
    }
    case "archivo":
      return { id: b.id, tipo: "archivo", url: b.url, nombre: b.nombre, tamano: b.tamano, descripcion: b.descripcion };
    case "boton":
      return { id: b.id, tipo: "boton", texto: b.texto, url: b.url, nueva: b.nueva };
    case "quiz": {
      const lista = ctx.preguntas.get(ctx.pasoId) ?? [];
      if (lista.length === 0) return null;
      const e = ctx.estados.get(ctx.pasoId) ?? { aprobado: false, mejor: null, usados: 0 };
      return { id: b.id, tipo: "quiz", preguntas: b.mezclar ? mezclar(lista) : lista, minimo: b.minimo, intentos: b.intentos, mezclar: b.mezclar, mostrar: b.mostrar, aprobado: e.aprobado, mejorNota: e.mejor, usados: e.usados };
    }
    case "actividad": {
      const titulo = b.actividadId ? ctx.actividades.get(b.actividadId) : undefined;
      return titulo ? { id: b.id, tipo: "actividad", titulo, texto: b.texto, href: `/formacion/${ctx.formacionId}#actividades` } : null;
    }
  }
}

// Una unidad con sus pasos y bloques. Lo que no es válido (direcciones que no son https, tipos desconocidos) no se muestra.
export async function getUnidad(formacionId: string, unidadId: string): Promise<UnidadDetalle | null> {
  if (!ES_ID.test(unidadId)) return null;
  const formacion = await getFormacion(formacionId);
  if (!formacion) return null;
  const indice = formacion.unidades.findIndex((u) => u.id === unidadId);
  if (indice < 0) return null;
  await asegurarPasos([formacionId]);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: filas } = await supabase.from("course_steps").select("id, title, blocks").eq("lesson_id", unidadId).order("position", { ascending: true });
  const base = (filas ?? []).map((f) => ({ id: f.id as string, titulo: f.title as string, bloques: leerBloques(f.blocks, { estricto: true, limpiarHtml: limpiarTextoRico }) }));

  // Las preguntas se leen con la llave del servidor (la tabla guarda también la respuesta
  // correcta y no es legible desde el navegador); aquí solo se sacan el texto y las opciones.
  const pasosConQuiz = base.filter((p) => p.bloques.some((b) => b.tipo === "quiz")).map((p) => p.id);
  const preguntas = new Map<string, { id: string; question: string; options: string[] }[]>();
  const estados = new Map<string, EstadoQuiz>();
  if (pasosConQuiz.length > 0) {
    const { data: qs } = await createAdminClient()
      .from("course_quiz_questions")
      .select("id, step_id, question, options")
      .in("step_id", pasosConQuiz)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });
    for (const q of qs ?? []) preguntas.set(q.step_id as string, [...(preguntas.get(q.step_id as string) ?? []), { id: q.id as string, question: q.question as string, options: q.options as string[] }]);
    if (user) {
      const { data: intentos } = await supabase.from("course_quiz_attempts").select("step_id, percent, passed").eq("user_id", user.id).in("step_id", pasosConQuiz);
      for (const a of intentos ?? []) {
        const e = estados.get(a.step_id as string) ?? { aprobado: false, mejor: null, usados: 0 };
        estados.set(a.step_id as string, { aprobado: e.aprobado || (a.passed as boolean), mejor: e.mejor === null || (a.percent as number) > e.mejor ? (a.percent as number) : e.mejor, usados: e.usados + 1 });
      }
    }
  }

  // Los títulos de las actividades que aparecen en los pasos (si la actividad ya no está activa, el bloque no se muestra)
  const idsActividad = [...new Set(base.flatMap((p) => p.bloques.flatMap((b) => (b.tipo === "actividad" && b.actividadId ? [b.actividadId] : []))))];
  const actividades = new Map<string, string>();
  if (idsActividad.length > 0) {
    const { data } = await supabase.from("course_activities").select("id, title").in("id", idsActividad).eq("activa", true);
    for (const a of data ?? []) actividades.set(a.id as string, a.title as string);
  }

  const pasos: PasoFacil[] = [];
  for (const p of base) {
    const bloques = p.bloques.flatMap((b) => aBloqueFacil(b, { formacionId, preguntas, estados, pasoId: p.id, actividades }) ?? []);
    if (bloques.length === 0) continue;
    const quiz = bloques.some((b) => b.tipo === "quiz");
    pasos.push({ id: p.id, titulo: p.titulo || "Paso", icono: ICONO_DE_PASO[tipoDeTipos(bloques.map((b) => b.tipo))], bloques, quiz, aprobado: !quiz || estados.get(p.id)?.aprobado === true });
  }

  return {
    formacion,
    unidad: formacion.unidades[indice],
    indice,
    anterior: formacion.unidades[indice - 1] ?? null,
    siguiente: formacion.unidades[indice + 1] ?? null,
    pasos,
    aprobado: pasos.every((p) => p.aprobado),
  };
}

// Qué pasos tiene de verdad cada unidad (para la portada del curso): solo los que tienen contenido.
// Los pasos que vienen después de un cuestionario sin aprobar salen bloqueados.
export type PasoPortada = { id: string; clave: string; titulo: string; bloqueado: boolean };

export async function getPasosPorUnidad(curso: { id: string; unidades: { id: string }[] }): Promise<Record<string, PasoPortada[]>> {
  const ids = curso.unidades.map((u) => u.id);
  if (ids.length === 0) return {};
  await asegurarPasos([curso.id]);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: filas } = await supabase.from("course_steps").select("id, lesson_id, title, blocks").in("lesson_id", ids).order("position", { ascending: true });
  const pasos = (filas ?? []).map((f) => ({ id: f.id as string, lessonId: f.lesson_id as string, titulo: f.title as string, bloques: leerBloques(f.blocks, { estricto: true, limpiarHtml: limpiarTextoRico }) }));
  const conQuiz = pasos.filter((p) => p.bloques.some((b) => b.tipo === "quiz")).map((p) => p.id);

  const conPreguntas = new Set<string>();
  const aprobados = new Set<string>();
  if (conQuiz.length > 0) {
    const { data: qs } = await createAdminClient().from("course_quiz_questions").select("step_id").in("step_id", conQuiz);
    for (const q of qs ?? []) conPreguntas.add(q.step_id as string);
    if (user) {
      const { data: a } = await supabase.from("course_quiz_attempts").select("step_id").eq("user_id", user.id).eq("passed", true).in("step_id", conQuiz);
      for (const x of a ?? []) aprobados.add(x.step_id as string);
    }
  }

  const salida: Record<string, PasoPortada[]> = {};
  for (const u of curso.unidades) {
    const lista: PasoPortada[] = [];
    let bloquea = false;
    for (const p of pasos.filter((x) => x.lessonId === u.id)) {
      // Un paso se muestra si tiene algo que ver; el cuestionario cuenta solo si tiene preguntas.
      const bloques = p.bloques.filter((b) => (b.tipo === "quiz" ? conPreguntas.has(p.id) : bloqueTieneContenido(b)));
      if (bloques.length === 0) continue;
      lista.push({ id: p.id, clave: ICONO_DE_PASO[tipoDeTipos(bloques.map((b) => b.tipo))], titulo: p.titulo || "Paso", bloqueado: bloquea });
      if (bloques.some((b) => b.tipo === "quiz") && !aprobados.has(p.id)) bloquea = true;
    }
    salida[u.id] = lista;
  }
  return salida;
}
