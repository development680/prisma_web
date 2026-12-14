import "server-only";

import { createClient } from "@/lib/supabase/server";
import { CUPO_EBOOKS } from "@/lib/beneficios";
import { PLAN_POR_DEFECTO, esPlan, type PlanId } from "@/lib/membresia";

// anonimo: sin sesión · prueba: dentro de los 15 días gratis (solo muestra)
// bloqueado: sin prueba ni pago · descarga: libro comprado, elegido este mes (Follower Support) o modalidad con todo el catálogo
// cupo: miembro de Follower Support que aún puede elegir este libro este mes · agotado: ya eligió sus 2 e-books del mes
export type EstadoAcceso = "anonimo" | "prueba" | "bloqueado" | "descarga" | "cupo" | "agotado";

export type AccesoLibro = {
  estado: EstadoAcceso;
  userId: string | null;
  esMiembro: boolean;
  compro: boolean;
  diasPrueba: number; // días que le quedan; 0 si no tiene prueba activa
  tuvoPrueba: boolean; // tuvo prueba y ya terminó
  plan: PlanId | null; // modalidad de acompañamiento si es miembro
  cupoTotal: number | null; // e-books que puede elegir al mes; null = todo el catálogo
  cupoUsado: number; // e-books que ya eligió este mes
  elegido: boolean; // este libro es uno de los que eligió este mes
};

// Primer día del mes actual (UTC) en formato AAAA-MM-01: el cupo se renueva cada mes.
export function periodoActual(ahora: Date = new Date()): string {
  return `${ahora.getUTCFullYear()}-${String(ahora.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

const DIA_MS = 24 * 60 * 60 * 1000;

export async function calcularAcceso(libroId: string): Promise<AccesoLibro> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { estado: "anonimo", userId: null, esMiembro: false, compro: false, diasPrueba: 0, tuvoPrueba: false, plan: null, cupoTotal: null, cupoUsado: 0, elegido: false };

  const [{ data: perfil }, { data: acceso }] = await Promise.all([
    supabase.from("profiles").select("has_membership, membership_expires_at, trial_ends_at, membership_plan").eq("id", user.id).maybeSingle(),
    supabase.from("book_access").select("libro_id").eq("user_id", user.id).eq("libro_id", libroId).maybeSingle(),
  ]);

  const ahora = Date.now();
  const vence = perfil?.membership_expires_at ? new Date(perfil.membership_expires_at).getTime() : null;
  const esMiembro = !!perfil?.has_membership && (vence === null || vence > ahora);
  const compro = !!acceso;
  const finPrueba = perfil?.trial_ends_at ? new Date(perfil.trial_ends_at).getTime() : null;
  const diasPrueba = finPrueba && finPrueba > ahora ? Math.ceil((finPrueba - ahora) / DIA_MS) : 0;

  const plan: PlanId | null = esMiembro ? (esPlan(perfil?.membership_plan) ? perfil.membership_plan : PLAN_POR_DEFECTO) : null;
  const cupoTotal = plan ? CUPO_EBOOKS[plan] : null;

  // Follower Support: solo los e-books que eligió este mes (o que compró). Las otras modalidades, todo el catálogo.
  let cupoUsado = 0;
  let elegido = false;
  if (esMiembro && cupoTotal !== null) {
    const { data: picks } = await supabase.from("membership_picks").select("libro_id").eq("user_id", user.id).eq("periodo", periodoActual());
    cupoUsado = picks?.length ?? 0;
    elegido = !!picks?.some((p) => p.libro_id === libroId);
  }

  let estado: EstadoAcceso;
  if (compro || (esMiembro && cupoTotal === null) || elegido) estado = "descarga";
  else if (esMiembro) estado = cupoUsado < (cupoTotal ?? 0) ? "cupo" : "agotado";
  else estado = diasPrueba > 0 ? "prueba" : "bloqueado";
  return { estado, userId: user.id, esMiembro, compro, diasPrueba, tuvoPrueba: finPrueba !== null && diasPrueba === 0, plan, cupoTotal, cupoUsado, elegido };
}
