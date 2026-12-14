"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type PerfilState = { error: string | null; guardado: boolean };

export async function guardarDatos(_prev: PerfilState, formData: FormData): Promise<PerfilState> {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const apellido = String(formData.get("apellido") ?? "").trim();
  const celular = String(formData.get("celular") ?? "").trim();
  const ciudad = String(formData.get("ciudad") ?? "").trim();

  if (!nombre) return { error: "Escribe tu nombre.", guardado: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión terminó. Entra de nuevo.", guardado: false };

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: nombre,
      last_name: apellido || null,
      phone: celular || null,
      city: ciudad || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) return { error: "No pudimos guardar los cambios. Intenta de nuevo.", guardado: false };

  // Mantiene el nombre de la cuenta de acceso igual al del perfil.
  await supabase.auth.updateUser({ data: { full_name: nombre } });

  revalidatePath("/", "layout");
  return { error: null, guardado: true };
}

export type ClaveState = { error: string | null; listo: boolean };

export async function cambiarClave(_prev: ClaveState, formData: FormData): Promise<ClaveState> {
  const clave = String(formData.get("clave") ?? "");
  const repetida = String(formData.get("repetida") ?? "");

  if (clave.length < 8) return { error: "La contraseña debe tener al menos 8 letras o números.", listo: false };
  if (clave !== repetida) return { error: "Las dos contraseñas no son iguales. Escríbelas de nuevo.", listo: false };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: clave });
  if (error) return { error: "No pudimos cambiar la contraseña. Intenta de nuevo.", listo: false };

  return { error: null, listo: true };
}
