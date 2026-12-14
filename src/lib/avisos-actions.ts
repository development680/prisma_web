"use server";

import { createClient } from "@/lib/supabase/server";
import { SECCIONES } from "@/lib/secciones";

// Secciones que pueden pedir aviso (las del menú y Recursos, que todavía no tiene contenido).
const SECCIONES_CON_AVISO = [...SECCIONES.map((s) => s.slug), "recursos"];

// Guarda (o quita) el "Avísame" de una sección que todavía no tiene contenido.
// Devuelve false si no se pudo guardar, para que la pantalla deshaga el cambio, y "sin-sesion"
// si quien pide es un visitante (la pantalla lo lleva a crear su cuenta).
export async function pedirAviso(seccion: string, activo: boolean): Promise<boolean | "sin-sesion"> {
  if (!SECCIONES_CON_AVISO.includes(seccion)) return false;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "sin-sesion";

  const { error } = activo
    ? await supabase.from("section_notify").upsert({ user_id: user.id, section: seccion }, { onConflict: "user_id,section" })
    : await supabase.from("section_notify").delete().eq("user_id", user.id).eq("section", seccion);
  return !error;
}
