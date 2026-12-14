import "server-only";

import { createAdminClient } from "@/lib/supabase/server";
import { notificar } from "@/lib/notificar";
import { revisarCertificadoAutomatico } from "@/lib/certificados";
import type { Evaluacion } from "@/lib/actividades-tipos";

// Guarda la calificación de una entrega (la de la IA o la de una persona del equipo): calcula el puntaje, decide si aprobó,
// avisa a la persona en su campanita y, si ya aprobó todo, le emite el certificado. Se puede volver a calificar (ajustar).
export async function guardarCalificacion(entregaId: string, evaluacion: Evaluacion, origen: "ia" | "manual", calificadaPor?: string): Promise<{ ok: true; puntaje: number; aprobada: boolean } | { ok: false; error: string }> {
  const admin = createAdminClient();
  const { data: entrega } = await admin.from("course_submissions").select("id, user_id, activity_id").eq("id", entregaId).maybeSingle();
  if (!entrega) return { ok: false, error: "No se encontró la entrega." };
  const { data: act } = await admin.from("course_activities").select("title, course_id, nota_aprobacion").eq("id", entrega.activity_id).maybeSingle();
  if (!act) return { ok: false, error: "No se encontró la actividad." };

  const puntaje = evaluacion.criterios.reduce((s, c) => s + c.nota, 0);
  const aprobada = puntaje >= act.nota_aprobacion;
  const { error } = await admin
    .from("course_submissions")
    .update({ estado: "calificada", origen, evaluacion, puntaje, aprobada, calificada_en: new Date().toISOString(), calificada_por: calificadaPor ?? null })
    .eq("id", entregaId);
  if (error) return { ok: false, error: "No se pudo guardar la calificación." };

  await notificar(entrega.user_id as string, {
    tipo: "aviso",
    titulo: aprobada ? "¡Aprobaste tu actividad!" : "Tu actividad ya tiene calificación",
    cuerpo: `«${act.title}»: ${puntaje} de ${evaluacion.criterios.length * 5} puntos.${aprobada ? "" : " Puedes revisar los comentarios y volver a intentarlo si te quedan intentos."}`,
    enlace: `/formacion/${act.course_id}`,
  });
  if (aprobada) await revisarCertificadoAutomatico(entrega.user_id as string, act.course_id as string);
  return { ok: true, puntaje, aprobada };
}
