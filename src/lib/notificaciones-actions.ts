"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import type { Notificacion } from "./notificaciones-tipos";

// Los recordatorios programados salen solos cuando llega su hora (con pg_cron si el proyecto lo tiene). Si no, el sitio
// los envía aquí, la próxima vez que alguien consulta sus avisos. Se limita a una revisión por minuto por servidor.
let ultimaRevision = 0;
async function enviarVencidos() {
  const ahora = Date.now();
  if (ahora - ultimaRevision < 60_000) return;
  ultimaRevision = ahora;
  try {
    await createAdminClient().rpc("enviar_recordatorios_vencidos");
  } catch {
    // la migración 33 puede no estar corrida todavía
  }
}

export async function getMisNotificaciones(): Promise<{ items: Notificacion[]; sinLeer: number }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { items: [], sinLeer: 0 };

  await enviarVencidos();

  const [{ data }, { count }] = await Promise.all([
    supabase.from("notificaciones").select("id, tipo, titulo, cuerpo, enlace_url, leida, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("notificaciones").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("leida", false),
  ]);
  return {
    items: (data ?? []).map((n) => ({ id: n.id as string, tipo: n.tipo as string, titulo: n.titulo as string, cuerpo: (n.cuerpo as string) ?? "", enlace: (n.enlace_url as string | null) ?? null, leida: !!n.leida, creada: n.created_at as string })),
    sinLeer: count ?? 0,
  };
}

// La política de la base de datos solo deja cambiar la columna «leida» y solo de las notificaciones propias.
export async function marcarLeida(id: string): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const supabase = await createClient();
  await supabase.from("notificaciones").update({ leida: true }).eq("id", id);
}

export async function marcarTodasLeidas(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from("notificaciones").update({ leida: true }).eq("user_id", user.id).eq("leida", false);
}
