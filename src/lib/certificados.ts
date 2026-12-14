import "server-only";

import { randomInt } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { notificar } from "@/lib/notificar";

// Letras y números sin parecidos (sin 0/O ni 1/I) para que el código se lea bien en papel.
const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const codigoNuevo = () => `PRI-${[0, 1, 2].map(() => Array.from({ length: 4 }, () => ALFABETO[randomInt(ALFABETO.length)]).join("")).join("-")}`;

export type Certificado = { id: string; codigo: string; nombre: string; cursoTitulo: string; emitido: string; origen: "automatico" | "manual" };

async function nombreDe(userId: string): Promise<string> {
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("full_name, last_name").eq("id", userId).maybeSingle();
  const nombre = [data?.full_name, data?.last_name].filter(Boolean).join(" ").trim();
  if (nombre) return nombre;
  const { data: u } = await admin.auth.admin.getUserById(userId);
  return (u.user?.email ?? "").split("@")[0] || "Participante";
}

// Emite el certificado de una persona en un curso (una sola vez: si ya tiene, devuelve el que tiene).
export async function emitirCertificado(userId: string, cursoId: string, origen: "automatico" | "manual"): Promise<{ ok: true; certificado: Certificado; nuevo: boolean } | { ok: false; error: string }> {
  const admin = createAdminClient();
  const { data: curso } = await admin.from("courses").select("id, title").eq("id", cursoId).maybeSingle();
  if (!curso) return { ok: false, error: "No se encontró el curso." };

  const aCertificado = (f: { id: string; codigo: string; nombre: string; curso_titulo: string; emitido_at: string; origen: string }): Certificado => ({ id: f.id, codigo: f.codigo, nombre: f.nombre, cursoTitulo: f.curso_titulo, emitido: f.emitido_at, origen: f.origen as Certificado["origen"] });

  const { data: previo } = await admin.from("certificates").select("id, codigo, nombre, curso_titulo, emitido_at, origen").eq("user_id", userId).eq("course_id", cursoId).maybeSingle();
  if (previo) return { ok: true, certificado: aCertificado(previo), nuevo: false };

  const nombre = await nombreDe(userId);
  for (let intento = 0; intento < 4; intento++) {
    const { data, error } = await admin
      .from("certificates")
      .insert({ user_id: userId, course_id: cursoId, codigo: codigoNuevo(), nombre, curso_titulo: curso.title, origen })
      .select("id, codigo, nombre, curso_titulo, emitido_at, origen")
      .single();
    if (data) {
      await notificar(userId, { tipo: "aviso", titulo: "¡Tu certificado está listo!", cuerpo: `Completaste «${curso.title}». Ya puedes verlo e imprimirlo.`, enlace: `/certificado/${data.codigo}` });
      return { ok: true, certificado: aCertificado(data), nuevo: true };
    }
    // 23505 = ya existe: el código se repitió (se prueba otro) o dos pedidos emitieron a la vez (se devuelve el que quedó).
    if (error?.code !== "23505") return { ok: false, error: "No se pudo emitir el certificado." };
    const { data: ya } = await admin.from("certificates").select("id, codigo, nombre, curso_titulo, emitido_at, origen").eq("user_id", userId).eq("course_id", cursoId).maybeSingle();
    if (ya) return { ok: true, certificado: aCertificado(ya), nuevo: false };
  }
  return { ok: false, error: "No se pudo emitir el certificado." };
}

// Regla del certificado automático: el curso tiene actividades, la persona aprobó TODAS las activas y terminó todas las unidades.
export async function revisarCertificadoAutomatico(userId: string, cursoId: string): Promise<void> {
  const admin = createAdminClient();
  const [{ data: actividades }, { data: unidades }] = await Promise.all([
    admin.from("course_activities").select("id").eq("course_id", cursoId).eq("activa", true),
    admin.from("course_lessons").select("id").eq("course_id", cursoId),
  ]);
  const idsAct = (actividades ?? []).map((a) => a.id as string);
  const idsUni = (unidades ?? []).map((u) => u.id as string);
  if (idsAct.length === 0 || idsUni.length === 0) return;

  const [{ data: aprobadas }, { data: hechas }] = await Promise.all([
    admin.from("course_submissions").select("activity_id").eq("user_id", userId).eq("aprobada", true).in("activity_id", idsAct),
    admin.from("lesson_progress").select("lesson_id").eq("user_id", userId).in("lesson_id", idsUni),
  ]);
  const aprobo = new Set((aprobadas ?? []).map((a) => a.activity_id as string));
  const hizo = new Set((hechas ?? []).map((h) => h.lesson_id as string));
  if (idsAct.every((x) => aprobo.has(x)) && idsUni.every((x) => hizo.has(x))) await emitirCertificado(userId, cursoId, "automatico");
}

// Para la página pública del certificado (se entra con el código, sin sesión).
export async function getCertificadoPorCodigo(codigo: string): Promise<Certificado | null> {
  if (!/^PRI-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(codigo)) return null;
  const { data } = await createAdminClient().from("certificates").select("id, codigo, nombre, curso_titulo, emitido_at, origen").eq("codigo", codigo).maybeSingle();
  return data ? { id: data.id, codigo: data.codigo, nombre: data.nombre, cursoTitulo: data.curso_titulo, emitido: data.emitido_at, origen: data.origen as Certificado["origen"] } : null;
}
