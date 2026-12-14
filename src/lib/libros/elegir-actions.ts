"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { getLibro } from "@/lib/libros/catalogo";
import { calcularAcceso, periodoActual } from "@/lib/libros/access";

export type ResultadoElegir = { ok: true } | { ok: false; error: string };

// Follower Support: elige un e-book como uno de sus 2 del mes. El cupo se comprueba aquí, en el servidor;
// la persona no puede escribir en la tabla por su cuenta (solo leer lo suyo).
export async function elegirLibro(libroId: string): Promise<ResultadoElegir> {
  const libro = await getLibro(libroId);
  if (!libro || !libro.hasPdf) return { ok: false, error: "Este libro todavía no está disponible." };

  const acceso = await calcularAcceso(libro.id);
  if (!acceso.userId) return { ok: false, error: "Entra a tu cuenta para elegir tu e-book." };
  if (acceso.estado === "descarga") return { ok: true };
  if (acceso.estado === "agotado") return { ok: false, error: "Ya elegiste tus e-books de este mes. El mes que viene podrás elegir otros." };
  if (acceso.estado !== "cupo") return { ok: false, error: "Esta opción es para quienes tienen Follower Support." };

  const { error } = await createAdminClient()
    .from("membership_picks")
    .upsert({ user_id: acceso.userId, libro_id: libro.id, periodo: periodoActual() }, { onConflict: "user_id,libro_id,periodo", ignoreDuplicates: true });
  if (error) return { ok: false, error: "No se pudo guardar tu elección. Inténtalo de nuevo." };

  revalidatePath(`/ebooks/${libro.id}`);
  revalidatePath("/membresia");
  revalidatePath("/beneficios");
  return { ok: true };
}
