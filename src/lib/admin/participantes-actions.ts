"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "./guard";
import { emitirCertificado } from "@/lib/certificados";

const ES_ID = /^[0-9a-f-]{36}$/i;
const DIAS_INACTIVO = 14;
const MAX_PARTICIPANTES = 300;

export type EstadoParticipante = "finalizado" | "en_curso" | "inactivo";

export type ParticipanteCurso = {
  userId: string;
  nombre: string;
  correo: string;
  miembro: boolean;
  hechas: number;
  total: number;
  pct: number;
  ultima: string | null; // última vez que terminó una unidad o intentó un cuestionario
  estado: EstadoParticipante;
  certificado: boolean;
  unidades: { id: string; titulo: string; hecha: string | null; mejorNota: number | null; intentos: number }[];
};

export type DatosParticipantes = { items: ParticipanteCurso[]; totalUnidades: number; recortado: boolean };

// En PRISMA los cursos publicados los puede abrir cualquier persona con cuenta (no hay inscripción aparte). Por eso un
// «participante» es quien ya empezó: terminó alguna unidad o hizo algún intento de cuestionario del curso.
export async function getParticipantesCurso(cursoId: string): Promise<{ ok: true; datos: DatosParticipantes } | { ok: false; error: string }> {
  await requireAdmin();
  if (!ES_ID.test(cursoId)) return { ok: false, error: "Falta el curso." };
  const admin = createAdminClient();

  const { data: unidades } = await admin.from("course_lessons").select("id, title, position").eq("course_id", cursoId).order("position", { ascending: true });
  const lista = unidades ?? [];
  if (lista.length === 0) return { ok: true, datos: { items: [], totalUnidades: 0, recortado: false } };
  const ids = lista.map((u) => u.id as string);

  const [{ data: progreso }, { data: intentos }, { data: certs }] = await Promise.all([
    admin.from("lesson_progress").select("user_id, lesson_id, completed_at").in("lesson_id", ids),
    admin.from("course_quiz_attempts").select("user_id, lesson_id, percent, created_at").in("lesson_id", ids),
    // Si la migración 34 todavía no está, esta tabla no existe y nadie aparece con certificado.
    admin.from("certificates").select("user_id").eq("course_id", cursoId),
  ]);
  const conCertificado = new Set((certs ?? []).map((c) => c.user_id as string));

  const porPersona = new Map<string, { hechas: Map<string, string>; intentos: { lesson: string; pct: number; en: string }[] }>();
  const de = (id: string) => {
    let x = porPersona.get(id);
    if (!x) porPersona.set(id, (x = { hechas: new Map(), intentos: [] }));
    return x;
  };
  for (const p of progreso ?? []) de(p.user_id as string).hechas.set(p.lesson_id as string, p.completed_at as string);
  for (const a of intentos ?? []) de(a.user_id as string).intentos.push({ lesson: a.lesson_id as string, pct: a.percent as number, en: a.created_at as string });

  const personas = [...porPersona.keys()];
  const recortado = personas.length > MAX_PARTICIPANTES;
  const visibles = personas.slice(0, MAX_PARTICIPANTES);

  const [{ data: perfiles }, correos] = await Promise.all([
    visibles.length ? admin.from("profiles").select("id, full_name, last_name, has_membership").in("id", visibles) : Promise.resolve({ data: [] }),
    Promise.all(visibles.map(async (id) => [id, (await admin.auth.admin.getUserById(id)).data.user?.email ?? ""] as const)),
  ]);
  const perfilDe = new Map((perfiles ?? []).map((p) => [p.id as string, p]));
  const correoDe = new Map(correos);

  const limite = Date.now() - DIAS_INACTIVO * 864e5;
  const items: ParticipanteCurso[] = visibles.map((id) => {
    const x = porPersona.get(id)!;
    const p = perfilDe.get(id);
    const fechas = [...x.hechas.values(), ...x.intentos.map((i) => i.en)].sort();
    const ultima = fechas.at(-1) ?? null;
    const hechas = lista.filter((u) => x.hechas.has(u.id as string)).length;
    const estado: EstadoParticipante = hechas === lista.length ? "finalizado" : ultima && new Date(ultima).getTime() < limite ? "inactivo" : "en_curso";
    return {
      userId: id,
      nombre: [p?.full_name, p?.last_name].filter(Boolean).join(" ") || "Sin nombre",
      correo: correoDe.get(id) ?? "",
      miembro: !!p?.has_membership,
      hechas,
      total: lista.length,
      pct: Math.round((hechas / lista.length) * 100),
      ultima,
      estado,
      certificado: conCertificado.has(id),
      unidades: lista.map((u) => {
        const suyos = x.intentos.filter((i) => i.lesson === u.id);
        return { id: u.id as string, titulo: u.title as string, hecha: x.hechas.get(u.id as string) ?? null, mejorNota: suyos.length ? Math.max(...suyos.map((i) => i.pct)) : null, intentos: suyos.length };
      }),
    };
  });
  items.sort((a, b) => (b.ultima ?? "").localeCompare(a.ultima ?? ""));
  return { ok: true, datos: { items, totalUnidades: lista.length, recortado } };
}

// Borra las unidades terminadas y los intentos de cuestionario de esa persona SOLO en este curso.
export async function reiniciarAvanceParticipante(cursoId: string, userId: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!ES_ID.test(cursoId) || !ES_ID.test(userId)) return { ok: false, error: "Datos no válidos." };
  const admin = createAdminClient();
  const { data: unidades } = await admin.from("course_lessons").select("id").eq("course_id", cursoId);
  const ids = (unidades ?? []).map((u) => u.id as string);
  if (ids.length === 0) return { ok: true };
  const [a, b] = await Promise.all([admin.from("lesson_progress").delete().eq("user_id", userId).in("lesson_id", ids), admin.from("course_quiz_attempts").delete().eq("user_id", userId).in("lesson_id", ids)]);
  if (a.error || b.error) return { ok: false, error: "No se pudo reiniciar el avance." };
  revalidatePath("/", "layout");
  return { ok: true };
}

// Emite el certificado de una persona de este curso aunque no haya cumplido los requisitos (caso especial).
export async function emitirCertificadoParticipante(cursoId: string, userId: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!ES_ID.test(cursoId) || !ES_ID.test(userId)) return { ok: false, error: "Datos no válidos." };
  const r = await emitirCertificado(userId, cursoId, "manual");
  return r.ok ? { ok: true } : { ok: false, error: r.error };
}
