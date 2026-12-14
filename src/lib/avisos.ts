import "server-only";

import { createClient } from "@/lib/supabase/server";

// Secciones "Muy pronto" por las que la persona pidió que le avisen. Si la tabla
// todavía no existe (falta correr la migración 24), devuelve una lista vacía.
export async function getAvisos(): Promise<string[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase.from("section_notify").select("section").eq("user_id", user.id);
  return (data ?? []).map((r) => r.section as string);
}
