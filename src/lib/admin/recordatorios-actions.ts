"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "./guard";
import { enlaceValido } from "@/lib/notificaciones-tipos";

export type Audiencia = "todos" | "miembros" | "cursos";

export type RecordatorioAdmin = {
  id: string;
  titulo: string;
  cuerpo: string;
  enlace: string | null;
  audiencia: Audiencia;
  cursos: string[];
  enviarEn: string;
  enviado: boolean;
  enviadoEn: string | null;
  personas: number;
};

export type DatosRecordatorios = {
  items: RecordatorioAdmin[];
  cursos: { id: string; titulo: string }[];
  totalPersonas: number;
  totalMiembros: number;
  falta: boolean;
  error?: string;
};

const ES_ID = /^[0-9a-f-]{36}$/i;
const TABLA_FALTA = new Set(["PGRST205", "PGRST200", "42P01"]);

export async function getRecordatoriosAdmin(): Promise<DatosRecordatorios> {
  await requireAdmin();
  const admin = createAdminClient();
  // Al entrar al panel se envían los programados que ya llegaron a su hora (si el proyecto no tiene pg_cron).
  await admin.rpc("enviar_recordatorios_vencidos");

  const [{ data, error }, { data: cursos }, { count: personas }, { count: miembros }] = await Promise.all([
    admin.from("recordatorios").select("id, titulo, cuerpo, enlace_url, audiencia, cursos, enviar_en, enviado, enviado_en, usuarios_enviados").order("enviar_en", { ascending: false }).limit(200),
    admin.from("courses").select("id, title").order("title"),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("has_membership", true),
  ]);
  if (error) return { items: [], cursos: [], totalPersonas: 0, totalMiembros: 0, falta: TABLA_FALTA.has(error.code ?? ""), error: error.message };

  return {
    items: (data ?? []).map((r) => ({
      id: r.id as string,
      titulo: r.titulo as string,
      cuerpo: (r.cuerpo as string) ?? "",
      enlace: (r.enlace_url as string | null) ?? null,
      audiencia: r.audiencia as Audiencia,
      cursos: (r.cursos as string[]) ?? [],
      enviarEn: r.enviar_en as string,
      enviado: !!r.enviado,
      enviadoEn: (r.enviado_en as string | null) ?? null,
      personas: Number(r.usuarios_enviados ?? 0),
    })),
    cursos: (cursos ?? []).map((c) => ({ id: c.id as string, titulo: c.title as string })),
    totalPersonas: personas ?? 0,
    totalMiembros: miembros ?? 0,
    falta: false,
  };
}

export type ResultadoRecordatorio = { ok: true; enviado: boolean; personas: number } | { ok: false; error: string };

// Crea (o, si trae id y aún no salió, actualiza) un recordatorio y lo envía ya o lo deja programado.
// cuando = "ahora" | fecha en formato ISO. Para «cursos», cursos = lista de ids separados por coma.
export async function guardarRecordatorio(fd: FormData): Promise<ResultadoRecordatorio> {
  const { user } = await requireAdmin();
  const admin = createAdminClient();

  const id = String(fd.get("id") ?? "").trim();
  const titulo = String(fd.get("titulo") ?? "").trim().slice(0, 120);
  const cuerpo = String(fd.get("cuerpo") ?? "").trim().slice(0, 1000);
  const enlace = String(fd.get("enlace") ?? "").trim().slice(0, 500);
  const audiencia = String(fd.get("audiencia") ?? "todos") as Audiencia;
  const cuando = String(fd.get("cuando") ?? "ahora");
  const cursos = String(fd.get("cursos") ?? "").split(",").map((c) => c.trim()).filter(Boolean);

  if (!titulo) return { ok: false, error: "Escribe el título del mensaje." };
  if (id && !ES_ID.test(id)) return { ok: false, error: "Recordatorio no válido." };
  if (!["todos", "miembros", "cursos"].includes(audiencia)) return { ok: false, error: "Audiencia no válida." };
  if (enlace && !enlaceValido(enlace)) return { ok: false, error: "El enlace debe empezar por «/» (una página de PRISMA) o por «https://»." };
  if (audiencia === "cursos" && (cursos.length === 0 || cursos.some((c) => !ES_ID.test(c)))) return { ok: false, error: "Elige al menos un curso." };

  let enviarEn = new Date();
  if (cuando !== "ahora") {
    enviarEn = new Date(cuando);
    if (Number.isNaN(enviarEn.getTime())) return { ok: false, error: "La fecha de envío no es válida." };
  }
  const inmediato = enviarEn.getTime() <= Date.now() + 30_000;

  const fila = { titulo, cuerpo, enlace_url: enlace || null, audiencia, cursos: audiencia === "cursos" ? cursos : [], enviar_en: inmediato ? new Date().toISOString() : enviarEn.toISOString() };

  let rid = id;
  if (id) {
    const { data, error } = await admin.from("recordatorios").update(fila).eq("id", id).eq("enviado", false).select("id").maybeSingle();
    if (error || !data) return { ok: false, error: "Ese recordatorio ya se envió o no existe." };
  } else {
    const { data, error } = await admin.from("recordatorios").insert({ ...fila, created_by: user.id }).select("id").single();
    if (error || !data) return { ok: false, error: "No se pudo guardar. Inténtalo de nuevo." };
    rid = data.id as string;
  }

  let personas = 0;
  if (inmediato) {
    const { data: n, error } = await admin.rpc("enviar_recordatorio", { p_id: rid });
    if (error) return { ok: false, error: "Se guardó, pero no se pudo enviar. Pulsa «Enviar ahora» en la lista." };
    personas = Number(n ?? 0);
  }
  revalidatePath("/admin/recordatorios");
  return { ok: true, enviado: inmediato, personas: Math.max(0, personas) };
}

// Envía ya uno que estaba programado.
export async function enviarRecordatorioAhora(id: string): Promise<{ ok: boolean; personas?: number; error?: string }> {
  await requireAdmin();
  if (!ES_ID.test(id)) return { ok: false, error: "Recordatorio no válido." };
  const { data, error } = await createAdminClient().rpc("enviar_recordatorio", { p_id: id });
  if (error) return { ok: false, error: "No se pudo enviar." };
  const n = Number(data ?? -1);
  if (n < 0) return { ok: false, error: "Ese recordatorio ya se había enviado." };
  revalidatePath("/admin/recordatorios");
  return { ok: true, personas: n };
}

// Solo se eliminan los que aún no salieron; los enviados quedan como historial.
export async function eliminarRecordatorio(id: string): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  if (!ES_ID.test(id)) return { ok: false, error: "Recordatorio no válido." };
  const { data, error } = await createAdminClient().from("recordatorios").delete().eq("id", id).eq("enviado", false).select("id").maybeSingle();
  if (error || !data) return { ok: false, error: "Solo se pueden eliminar los que aún no se enviaron." };
  revalidatePath("/admin/recordatorios");
  return { ok: true };
}
