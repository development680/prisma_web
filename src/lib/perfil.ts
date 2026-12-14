import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getFormaciones } from "@/lib/formaciones";
import { DIMENSIONS } from "@/lib/dimensions";
import { PLAN_POR_DEFECTO, esPlan, type PlanId } from "@/lib/membresia";

export type EstadoMembresia =
  | { tipo: "miembro"; vence: string | null; plan: PlanId }
  | { tipo: "prueba"; dias: number }
  | { tipo: "sin"; pruebaTermino: boolean };

export type Perfil = {
  email: string;
  nombre: string;
  apellido: string;
  celular: string;
  ciudad: string;
  membresia: EstadoMembresia;
};

const DIA_MS = 24 * 60 * 60 * 1000;

// Los datos de la cuenta y el estado de membresía (tal cual están en PRISMA).
export async function getPerfil(): Promise<Perfil> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = user
    ? await supabase
        .from("profiles")
        .select("full_name, last_name, phone, city, has_membership, membership_plan, membership_expires_at, trial_ends_at")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  const ahora = Date.now();
  const vence = data?.membership_expires_at ? new Date(data.membership_expires_at).getTime() : null;
  const esMiembro = !!data?.has_membership && (vence === null || vence > ahora);
  const finPrueba = data?.trial_ends_at ? new Date(data.trial_ends_at).getTime() : null;
  const diasPrueba = finPrueba && finPrueba > ahora ? Math.ceil((finPrueba - ahora) / DIA_MS) : 0;

  const membresia: EstadoMembresia = esMiembro
    ? { tipo: "miembro", vence: data?.membership_expires_at ?? null, plan: esPlan(data?.membership_plan) ? data.membership_plan : PLAN_POR_DEFECTO }
    : diasPrueba > 0
      ? { tipo: "prueba", dias: diasPrueba }
      : { tipo: "sin", pruebaTermino: finPrueba !== null };

  return {
    email: user?.email ?? "",
    nombre: data?.full_name ?? "",
    apellido: data?.last_name ?? "",
    celular: data?.phone ?? "",
    ciudad: data?.city ?? "",
    membresia,
  };
}

export type Progreso = {
  unidadesHechas: number;
  formacionesTerminadas: number;
  actividadesEmpezadas: number;
  temas: { slug: string; titulo: string; actividades: number }[];
};

// Cifras reales: unidades hechas, formaciones terminadas y actividades en las
// que la persona ya guardó avance (por tema).
export async function getProgreso(): Promise<Progreso> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const formaciones = await getFormaciones();
  const porTema = new Map<string, Set<string>>();
  if (user) {
    const { data } = await supabase.from("activity_progress").select("dimension_slug, activity_key").eq("user_id", user.id);
    (data ?? []).forEach((r) => {
      if (!porTema.has(r.dimension_slug)) porTema.set(r.dimension_slug, new Set());
      porTema.get(r.dimension_slug)!.add(r.activity_key);
    });
  }

  const temas = DIMENSIONS.filter((d) => porTema.has(d.slug)).map((d) => ({
    slug: d.slug,
    titulo: d.title,
    actividades: porTema.get(d.slug)!.size,
  }));

  return {
    unidadesHechas: formaciones.reduce((s, f) => s + f.hechas, 0),
    formacionesTerminadas: formaciones.filter((f) => f.unidades.length > 0 && f.hechas === f.unidades.length).length,
    actividadesEmpezadas: temas.reduce((s, t) => s + t.actividades, 0),
    temas,
  };
}
