"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { rutaInternaSegura } from "./safe-next";

export type AuthState = { error: string | null };

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = rutaInternaSegura(String(formData.get("next") ?? ""), "/");

  if (!email || !password) return { error: "Escribe tu correo y tu contraseña." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "El correo o la contraseña no son correctos." };

  redirect(next);
}

// Registro: nombre, apellido, correo, celular (opcional) y contraseña. La cuenta es la
// misma de PRISMA (mismo Supabase), así que también sirve allá.
export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const apellido = String(formData.get("apellido") ?? "").trim();
  const email = String(formData.get("correo") ?? "").trim();
  const celular = String(formData.get("celular") ?? "").trim();
  const password = String(formData.get("clave") ?? "");
  const confirmar = String(formData.get("clave2") ?? "");

  if (!nombre || !apellido || !email || !password) return { error: "Completa tu nombre, tu apellido, tu correo y una contraseña." };
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };
  if (password !== confirmar) return { error: "Las contraseñas no coinciden." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: `${nombre} ${apellido}`.trim(), phone: celular || null } },
  });

  if (error) {
    return { error: error.code === "user_already_exists" ? "Ya existe una cuenta con ese correo. Prueba iniciar sesión." : "No pudimos crear la cuenta. Revisa los datos e intenta de nuevo." };
  }

  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
