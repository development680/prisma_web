"use server";

import { revalidatePath } from "next/cache";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { BENEFICIO_POR_TIPO, MAX_ABIERTAS, esTipoBeneficio, type EstadoSolicitud, type TipoBeneficio } from "@/lib/beneficios";
import { PLAN_POR_DEFECTO, esPlan } from "@/lib/membresia";

export type Solicitud = {
  id: string;
  tipo: TipoBeneficio;
  nombre: string;
  detalle: string;
  estado: EstadoSolicitud;
  respuesta: string | null;
  creada: string;
};

export type ResultadoSolicitud = { ok: true } | { ok: false; error: string };

const limpiar = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Un miembro pide un beneficio de su modalidad. Se comprueba aquí que la membresía esté vigente y que no pase el límite
// de su modalidad; luego el equipo de PENSER la revisa en el panel admin.
export async function pedirBeneficio(entrada: { tipo: string; nombre: string; detalle: string; contacto?: string }): Promise<ResultadoSolicitud> {
  if (!esTipoBeneficio(entrada.tipo)) return { ok: false, error: "Beneficio no válido." };
  const def = BENEFICIO_POR_TIPO[entrada.tipo];
  const nombre = limpiar(entrada.nombre, 160);
  const detalle = limpiar(entrada.detalle, 2000);
  const contacto = limpiar(entrada.contacto, 160);
  if (!nombre || !detalle) return { ok: false, error: "Completa los dos campos para enviar tu solicitud." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Entra a tu cuenta para pedir tu beneficio." };

  const { data: perfil } = await supabase.from("profiles").select("has_membership, membership_plan, membership_expires_at").eq("id", user.id).maybeSingle();
  const vence = perfil?.membership_expires_at ? new Date(perfil.membership_expires_at).getTime() : null;
  const esMiembro = !!perfil?.has_membership && (vence === null || vence > Date.now());
  if (!esMiembro) return { ok: false, error: "Los beneficios son para quienes acompañan a PENSER con su contribución mensual." };

  const plan = esPlan(perfil?.membership_plan) ? perfil.membership_plan : PLAN_POR_DEFECTO;
  const limite = def.limite[plan];
  if (limite === 0) return { ok: false, error: "Este beneficio no está incluido en tu modalidad de acompañamiento." };

  const { data: previas } = await supabase.from("beneficio_solicitudes").select("tipo, estado").eq("user_id", user.id);
  const vigentes = (previas ?? []).filter((s) => s.estado !== "rechazada");
  if (vigentes.filter((s) => s.estado === "pendiente" || s.estado === "en_revision").length >= MAX_ABIERTAS) {
    return { ok: false, error: "Tienes muchas solicitudes en revisión. Espera la respuesta del equipo antes de enviar otra." };
  }
  if (limite !== null && vigentes.filter((s) => s.tipo === entrada.tipo).length >= limite) {
    return { ok: false, error: "Ya usaste los cupos de este beneficio en tu modalidad." };
  }

  const { error } = await createAdminClient().from("beneficio_solicitudes").insert({ user_id: user.id, tipo: entrada.tipo, plan, nombre, detalle, contacto: contacto || null });
  if (error) return { ok: false, error: "No se pudo enviar tu solicitud. Inténtalo de nuevo." };

  revalidatePath("/beneficios");
  return { ok: true };
}
