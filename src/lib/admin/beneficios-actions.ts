"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "./guard";
import { notificar } from "@/lib/notificar";
import { esTipoBeneficio, type EstadoSolicitud, type TipoBeneficio } from "@/lib/beneficios";

export type SolicitudAdmin = {
  id: string;
  tipo: TipoBeneficio;
  plan: string | null;
  nombre: string;
  detalle: string;
  contacto: string | null;
  estado: EstadoSolicitud;
  respuesta: string | null;
  creada: string;
  persona: string;
  correo: string;
};

const ESTADOS: EstadoSolicitud[] = ["pendiente", "en_revision", "aprobada", "rechazada"];

export async function getSolicitudesAdmin(): Promise<SolicitudAdmin[]> {
  await requireAdmin();
  const admin = createAdminClient();
  const { data } = await admin.from("beneficio_solicitudes").select("id, user_id, tipo, plan, nombre, detalle, contacto, estado, respuesta, created_at").order("created_at", { ascending: false }).limit(500);
  const filas = (data ?? []).filter((s) => esTipoBeneficio(s.tipo));
  const ids = [...new Set(filas.map((s) => s.user_id as string))];
  const [{ data: perfiles }, correos] = await Promise.all([
    ids.length ? admin.from("profiles").select("id, full_name, last_name").in("id", ids) : Promise.resolve({ data: [] }),
    admin.auth.admin.listUsers({ page: 1, perPage: 500 }),
  ]);
  const nombres = new Map((perfiles ?? []).map((p) => [p.id as string, [p.full_name, p.last_name].filter(Boolean).join(" ")]));
  const lista = correos.data && "users" in correos.data ? correos.data.users : [];
  const correoDe = new Map(lista.map((u) => [u.id, u.email ?? ""]));
  return filas.map((s) => ({
    id: s.id as string,
    tipo: s.tipo as TipoBeneficio,
    plan: (s.plan as string | null) ?? null,
    nombre: s.nombre as string,
    detalle: s.detalle as string,
    contacto: (s.contacto as string | null) ?? null,
    estado: s.estado as EstadoSolicitud,
    respuesta: (s.respuesta as string | null) ?? null,
    creada: s.created_at as string,
    persona: nombres.get(s.user_id as string) || "—",
    correo: correoDe.get(s.user_id as string) ?? "",
  }));
}

// El equipo cambia el estado y, si quiere, deja una respuesta (por ejemplo el código de descuento). Se comprueba el rol aquí:
// una acción de servidor se puede invocar directamente, sin pasar por la página.
export async function actualizarSolicitud(id: string, estado: string, respuesta: string): Promise<{ ok: boolean }> {
  await requireAdmin();
  if (!ESTADOS.includes(estado as EstadoSolicitud)) return { ok: false };
  const admin = createAdminClient();
  const { data: previa } = await admin.from("beneficio_solicitudes").select("user_id, estado").eq("id", id).maybeSingle();
  const { error } = await admin
    .from("beneficio_solicitudes")
    .update({ estado, respuesta: respuesta.trim().slice(0, 2000) || null, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false };
  // Si cambió el estado, la persona se entera en su campanita.
  if (previa && previa.estado !== estado) {
    const texto = estado === "aprobada" ? "fue aprobada" : estado === "rechazada" ? "tiene respuesta" : estado === "en_revision" ? "está en revisión" : "volvió a quedar pendiente";
    await notificar(previa.user_id as string, { tipo: "beneficio", titulo: `Tu solicitud de beneficio ${texto}`, cuerpo: respuesta.trim().slice(0, 300), enlace: "/beneficios" });
  }
  revalidatePath("/admin/beneficios");
  revalidatePath("/beneficios");
  return { ok: true };
}
