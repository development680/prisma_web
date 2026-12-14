import "server-only";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getAllDimensionVideos } from "./dimension-settings-actions";
import { DIMENSIONS } from "@/lib/dimensions";

export type AdminNavCounts = {
  contenido: number;
  dimensionesSinVideo: number;
  programa: number;
  actividades: number;
  apoyo: number;
  interes: number;
  encuentros: number;
  eventosProximos: number;
  novedades: number;
  tienda: number;
  cursos: number;
  multimedia: number;
  usuarios: number;
  beneficiosPendientes: number;
  comprasPendientes: number;
  recursos: number;
  recordatoriosPorEnviar: number;
  entregasPorCalificar: number;
  certificados: number;
};

export async function getAdminNavCounts(): Promise<AdminNavCounts> {
  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  const [
    { count: contentItems },
    { count: programa },
    { count: actividades },
    { count: apoyo },
    { count: interes },
    { count: encuentros },
    { count: eventosProximos },
    { count: novedades },
    { count: ofertas },
    { count: libros },
    { count: tienda },
    { count: cursos },
    { count: multimedia },
    videos,
    { count: beneficiosPendientes },
    { count: comprasPendientes },
    { count: recursos },
    { count: recordatoriosPorEnviar },
    { count: entregasPorCalificar },
    { count: certificados },
  ] = await Promise.all([
    supabase.from("content_items").select("*", { count: "exact", head: true }),
    supabase.from("dimension_program_items").select("*", { count: "exact", head: true }),
    supabase.from("interactive_activities").select("*", { count: "exact", head: true }),
    supabase.from("support_circles").select("*", { count: "exact", head: true }),
    supabase.from("interest_circles").select("*", { count: "exact", head: true }),
    supabase.from("intergenerational_projects").select("*", { count: "exact", head: true }),
    supabase.from("community_events").select("*", { count: "exact", head: true }).gte("event_at", nowIso),
    supabase.from("novedades").select("*", { count: "exact", head: true }),
    supabase.from("ofertas").select("*", { count: "exact", head: true }),
    supabase.from("libros_catalogo").select("*", { count: "exact", head: true }),
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("courses").select("*", { count: "exact", head: true }),
    // Si la migración 28 todavía no se corrió, la tabla no existe y el conteo queda en 0.
    supabase.from("multimedia_items").select("*", { count: "exact", head: true }),
    getAllDimensionVideos(),
    // Si la migración 31 todavía no se corrió, la tabla no existe y el conteo queda en 0.
    supabase.from("beneficio_solicitudes").select("*", { count: "exact", head: true }).eq("estado", "pendiente"),
    supabase.from("membership_payments").select("*", { count: "exact", head: true }).eq("status", "pending"),
    // Si la migración 33 todavía no se corrió, estas tablas no existen y el conteo queda en 0.
    supabase.from("recursos").select("*", { count: "exact", head: true }),
    supabase.from("recordatorios").select("*", { count: "exact", head: true }).eq("enviado", false),
    // Si la migración 34 todavía no se corrió, estas tablas no existen y el conteo queda en 0.
    supabase.from("course_submissions").select("*", { count: "exact", head: true }).eq("estado", "en_revision"),
    supabase.from("certificates").select("*", { count: "exact", head: true }),
  ]);

  const dimensionesSinVideo = DIMENSIONS.filter((d) => !videos[d.slug]).length;

  let usuarios = 0;
  try {
    const admin = createAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
    usuarios = data && "total" in data ? data.total : 0;
  } catch {
    usuarios = 0;
  }

  return {
    contenido:
      (contentItems ?? 0) +
      (programa ?? 0) +
      (actividades ?? 0) +
      (apoyo ?? 0) +
      (interes ?? 0) +
      (encuentros ?? 0) +
      (eventosProximos ?? 0) +
      (novedades ?? 0) +
      (ofertas ?? 0) +
      (libros ?? 0) +
      (tienda ?? 0),
    dimensionesSinVideo,
    programa: programa ?? 0,
    actividades: actividades ?? 0,
    apoyo: apoyo ?? 0,
    interes: interes ?? 0,
    encuentros: encuentros ?? 0,
    eventosProximos: eventosProximos ?? 0,
    novedades: (novedades ?? 0) + (ofertas ?? 0) + (libros ?? 0),
    tienda: tienda ?? 0,
    cursos: cursos ?? 0,
    multimedia: multimedia ?? 0,
    usuarios,
    beneficiosPendientes: beneficiosPendientes ?? 0,
    comprasPendientes: comprasPendientes ?? 0,
    recursos: recursos ?? 0,
    recordatoriosPorEnviar: recordatoriosPorEnviar ?? 0,
    entregasPorCalificar: entregasPorCalificar ?? 0,
    certificados: certificados ?? 0,
  };
}
