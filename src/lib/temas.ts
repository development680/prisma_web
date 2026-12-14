import "server-only";

import { createClient } from "@/lib/supabase/server";

// Color de cada tema en el inicio, en el mismo orden que DIMENSIONS.
export const COLORES_TEMA = ["#aebd52", "#9fd3c9", "#ffb48a", "#e8c95a", "#b8a4e3", "#7fb7e6", "#e39bb6", "#8fd18a", "#ff8a74", "#d9c7a0"];

// Cada tema tiene 2 actividades interactivas (ver components/actividades/*ActividadesInteractivas.tsx).
// Si se agrega una, hay que subir este número.
export const ACTIVIDADES_POR_TEMA = 2;

// Cuántas actividades de cada tema ya empezó la persona (tiene avance guardado). Cifras reales:
// una actividad cuenta como "empezada" apenas se guarda algo, no necesariamente terminada.
export async function getActividadesEmpezadas(): Promise<Record<string, number>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return {};

  const { data } = await supabase.from("activity_progress").select("dimension_slug, activity_key").eq("user_id", user.id);
  const claves = new Map<string, Set<string>>();
  (data ?? []).forEach((r) => {
    if (!claves.has(r.dimension_slug)) claves.set(r.dimension_slug, new Set());
    claves.get(r.dimension_slug)!.add(r.activity_key);
  });
  return Object.fromEntries([...claves].map(([slug, set]) => [slug, Math.min(set.size, ACTIVIDADES_POR_TEMA)]));
}
