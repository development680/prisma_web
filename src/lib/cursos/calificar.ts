import { porcentaje } from "./pasos";
import { MAX_OPCIONES, type PreguntaDoc } from "./bloques";

// Lo que se le muestra a la persona al aprobar un cuestionario con «mostrar respuestas»: cuál era la correcta y por qué.
export type Revision = { id: string; correcta: number; explicacion: string }[];

export type ResultadoCuestionario =
  | { ok: true; correctas: number; total: number; porcentaje: number; aprobado: boolean; minimo: number; revision?: Revision; intentosRestantes?: number | null }
  | { ok: false; error: string };

// Califica las respuestas (id de pregunta -> opción elegida, desde 0) contra las preguntas con su respuesta correcta.
// Solo se usa en el servidor: las respuestas correctas nunca llegan al navegador de la persona.
export function calificarRespuestas(preguntas: Pick<PreguntaDoc, "id" | "options" | "correctIndex" | "explanation">[], respuestas: Record<string, number>, minimo: number, mostrar: boolean): ResultadoCuestionario {
  if (preguntas.length === 0) return { ok: false, error: "Este cuestionario no tiene preguntas." };
  for (const p of preguntas) {
    const r = respuestas[p.id];
    if (!Number.isInteger(r) || r < 0 || r >= Math.min(p.options.length, MAX_OPCIONES)) return { ok: false, error: "Responde todas las preguntas antes de enviar." };
  }
  const correctas = preguntas.filter((p) => respuestas[p.id] === p.correctIndex).length;
  const total = preguntas.length;
  const pct = porcentaje(correctas, total);
  const aprobado = pct >= minimo;
  return {
    ok: true,
    correctas,
    total,
    porcentaje: pct,
    aprobado,
    minimo,
    ...(aprobado && mostrar ? { revision: preguntas.map((p) => ({ id: p.id, correcta: p.correctIndex, explicacion: p.explanation })) } : {}),
  };
}
