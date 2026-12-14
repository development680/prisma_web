import "server-only";

import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { pasosDeUnidadAntigua } from "./antiguo";
import { bloquesPublicos } from "./doc";

// Id fijo a partir de un texto (con forma de uuid): convertir una unidad dos veces da los mismos ids y no duplica nada.
export function uuidDe(texto: string): string {
  const h = createHash("sha1").update(texto).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20, 32)}`;
}

// Convierte al formato de pasos y bloques las unidades que todavía están como antes (pasos fijos).
// Se llama al abrir un curso (el panel o la lectura de una persona): la primera vez convierte y después no hace nada.
// No borra lo anterior (las tablas viejas quedan intactas) y no falla si algo sale mal: la unidad se reintenta la próxima vez.
export async function asegurarPasos(cursoIds: string[]): Promise<void> {
  if (cursoIds.length === 0) return;
  try {
    const admin = createAdminClient();
    const { data: pendientes, error } = await admin.from("course_lessons").select("id, course_id, position").in("course_id", cursoIds).eq("steps_ready", false).order("position", { ascending: true });
    if (error || !pendientes || pendientes.length === 0) return;

    const ids = pendientes.map((l) => l.id as string);
    const cursosAfectados = [...new Set(pendientes.map((l) => l.course_id as string))];

    // La primera unidad de cada curso lleva su bienvenida (la imagen y el texto del curso).
    const { data: todas } = await admin.from("course_lessons").select("id, course_id, position").in("course_id", cursosAfectados).order("position", { ascending: true });
    const primera = new Map<string, string>();
    for (const l of todas ?? []) if (!primera.has(l.course_id as string)) primera.set(l.course_id as string, l.id as string);

    const [recursos, preguntas, unidades, cursos] = await Promise.all([
      admin.from("course_resources").select("id, lesson_id, kind, step, title, url, description, position").in("lesson_id", ids).order("position", { ascending: true }),
      admin.from("course_quiz_questions").select("id, lesson_id, question, options, correct_index, position, created_at").in("lesson_id", ids).is("step_id", null).order("position", { ascending: true }).order("created_at", { ascending: true }),
      admin.from("course_lessons").select("id, explanation_html").in("id", ids),
      admin.from("courses").select("id, welcome_image_url, welcome_text").in("id", cursosAfectados),
    ]);
    if (recursos.error || preguntas.error || unidades.error || cursos.error) return;

    const explicacion = new Map((unidades.data ?? []).map((u) => [u.id as string, (u.explanation_html as string | null) ?? ""]));
    const bienvenidaDe = new Map((cursos.data ?? []).map((c) => [c.id as string, { imagen: (c.welcome_image_url as string | null) ?? null, texto: (c.welcome_text as string | null) ?? "" }]));

    for (const l of pendientes) {
      const lid = l.id as string;
      const cid = l.course_id as string;
      const pasos = pasosDeUnidadAntigua(
        {
          recursos: (recursos.data ?? []).filter((r) => r.lesson_id === lid).map((r) => ({ id: r.id as string, kind: r.kind as string, step: (r.step as string | null) ?? null, title: r.title as string, url: r.url as string, description: (r.description as string | null) ?? "" })),
          explanationHtml: explicacion.get(lid) ?? "",
          preguntas: (preguntas.data ?? []).filter((q) => q.lesson_id === lid).map((q) => ({ id: q.id as string, question: q.question as string, options: q.options as string[], correctIndex: q.correct_index as number })),
          bienvenida: primera.get(cid) === lid ? bienvenidaDe.get(cid) ?? null : null,
        },
        (clave) => uuidDe(`${lid}:${clave}`)
      );

      if (pasos.length > 0) {
        const { error: eP } = await admin.from("course_steps").upsert(
          pasos.map((p, i) => ({ id: p.id, lesson_id: lid, title: p.title, position: i + 1, blocks: bloquesPublicos(p.bloques) })),
          { onConflict: "id", ignoreDuplicates: true }
        );
        if (eP) continue;
        // Las preguntas y los intentos de antes pasan a ser del paso del cuestionario.
        const pasoQuiz = pasos.find((p) => p.bloques.some((b) => b.tipo === "quiz"));
        if (pasoQuiz) {
          await admin.from("course_quiz_questions").update({ step_id: pasoQuiz.id }).eq("lesson_id", lid).is("step_id", null);
          await admin.from("course_quiz_attempts").update({ step_id: pasoQuiz.id }).eq("lesson_id", lid).is("step_id", null);
        }
      }
      await admin.from("course_lessons").update({ steps_ready: true }).eq("id", lid);
    }
  } catch {
    // Sin la migración 35 o con un fallo pasajero: no se rompe la página, se vuelve a intentar la próxima vez.
  }
}
