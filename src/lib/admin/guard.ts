import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { esRol, type Rol } from "./roles";

async function sesionConRol() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const rol: Rol = esRol(profile?.role) ? profile.role : "member";
  return { supabase, user, rol };
}

/**
 * Verifica que haya sesión y que el perfil del usuario tenga role='admin'.
 * Se llama tanto en el layout del panel como dentro de cada Server Action
 * de admin (una Server Action es un endpoint POST alcanzable
 * directamente, así que no basta con proteger la página que la invoca).
 * Quien es editor de novedades vuelve a su pantalla; el resto, al inicio.
 */
export async function requireAdmin() {
  const { supabase, user, rol } = await sesionConRol();
  if (rol === "editor_novedades") redirect("/admin/novedades");
  if (rol !== "admin") redirect("/");
  return { supabase, user, rol };
}

/**
 * Igual, pero deja pasar también al editor de novedades. Es para lo que el editor sí puede tocar
 * (Novedades y Podcast y videos). Las políticas RLS de la base de datos vuelven a comprobar el rol.
 */
export async function requireStaff() {
  const { supabase, user, rol } = await sesionConRol();
  if (rol !== "admin" && rol !== "editor_novedades") redirect("/");
  return { supabase, user, rol };
}
