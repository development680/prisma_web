"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { leerBloques } from "@/lib/cursos/bloques";
import { calificarRespuestas, type ResultadoCuestionario } from "@/lib/cursos/calificar";

const ES_ID = /^[0-9a-f-]{36}$/i;

// Califica el cuestionario de un paso en el servidor (las respuestas correctas nunca llegan al navegador)
// y guarda el intento. respuestas: id de pregunta -> opción elegida (desde 0).
export async function enviarCuestionario(formacionId: string, unidadId: string, pasoId: string, respuestas: Record<string, number>): Promise<ResultadoCuestionario> {
  if (!ES_ID.test(formacionId) || !ES_ID.test(unidadId) || !ES_ID.test(pasoId)) return { ok: false, error: "No se encontró el cuestionario." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Entra a tu cuenta para responder el cuestionario." };

  // La unidad y el paso deben verse con las reglas de acceso (curso publicado, o administración).
  const { data: unidad } = await supabase.from("course_lessons").select("id").eq("id", unidadId).eq("course_id", formacionId).maybeSingle();
  if (!unidad) return { ok: false, error: "No se encontró la unidad." };
  const { data: paso } = await supabase.from("course_steps").select("id, blocks").eq("id", pasoId).eq("lesson_id", unidadId).maybeSingle();
  const quiz = leerBloques(paso?.blocks, { estricto: true }).find((b) => b.tipo === "quiz");
  if (!paso || !quiz || quiz.tipo !== "quiz") return { ok: false, error: "Este paso no tiene cuestionario." };

  const admin = createAdminClient();
  const { data: filas } = await admin.from("course_quiz_questions").select("id, options, correct_index, explanation").eq("step_id", pasoId).order("position", { ascending: true });
  const preguntas = (filas ?? []).map((q) => ({ id: q.id as string, options: q.options as string[], correctIndex: q.correct_index as number, explanation: (q.explanation as string | null) ?? "" }));

  // Intentos permitidos: solo cuentan mientras la persona no haya aprobado (después puede repasar cuando quiera).
  const { data: previos } = await supabase.from("course_quiz_attempts").select("passed").eq("user_id", user.id).eq("step_id", pasoId);
  const usados = (previos ?? []).length;
  const yaAprobo = (previos ?? []).some((a) => a.passed);
  if (quiz.intentos > 0 && !yaAprobo && usados >= quiz.intentos) return { ok: false, error: "Ya usaste todos los intentos de este cuestionario." };

  const r = calificarRespuestas(preguntas, respuestas, quiz.minimo, quiz.mostrar);
  if (!r.ok) return r;

  const { error } = await admin.from("course_quiz_attempts").insert({ user_id: user.id, lesson_id: unidadId, step_id: pasoId, correct: r.correctas, total: r.total, percent: r.porcentaje, passed: r.aprobado });
  if (error) return { ok: false, error: "No se pudo guardar tu resultado. Inténtalo de nuevo." };

  revalidatePath("/", "layout");
  return { ...r, intentosRestantes: quiz.intentos > 0 ? Math.max(0, quiz.intentos - (usados + 1)) : null };
}

// Marca una unidad como terminada para la persona que tiene la sesión iniciada.
// Si la unidad tiene cuestionarios, hay que haberlos aprobado todos.
export async function completarUnidad(formacionId: string, unidadId: string) {
  if (!ES_ID.test(formacionId) || !ES_ID.test(unidadId)) return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // La unidad debe pertenecer a esa formación y verse con las reglas de acceso (curso publicado).
  const { data: unidad } = await supabase.from("course_lessons").select("id").eq("id", unidadId).eq("course_id", formacionId).maybeSingle();
  if (!unidad) return;

  const { data: conPreguntas } = await createAdminClient().from("course_quiz_questions").select("step_id").eq("lesson_id", unidadId).not("step_id", "is", null);
  const pasosQuiz = [...new Set((conPreguntas ?? []).map((q) => q.step_id as string))];
  if (pasosQuiz.length > 0) {
    const { data: aprobados } = await supabase.from("course_quiz_attempts").select("step_id").eq("user_id", user.id).eq("passed", true).in("step_id", pasosQuiz);
    const hechos = new Set((aprobados ?? []).map((a) => a.step_id as string));
    if (!pasosQuiz.every((id) => hechos.has(id))) return;
  }

  // Si ya estaba terminada, la clave primaria evita el duplicado: no es un error.
  await supabase.from("lesson_progress").insert({ user_id: user.id, lesson_id: unidadId });
  revalidatePath("/", "layout");
}
