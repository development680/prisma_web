import "server-only";

import { createAdminClient } from "@/lib/supabase/server";
import { enlaceValido } from "./notificaciones-tipos";

// Deja un aviso en la campanita de UNA persona (por ejemplo «¡Compra aprobada!»). Solo el servidor puede crear
// notificaciones. Si algo falla no se interrumpe lo que se estaba haciendo: el aviso es un extra.
export async function notificar(userId: string, aviso: { tipo: "compra" | "beneficio" | "aviso"; titulo: string; cuerpo?: string; enlace?: string }) {
  try {
    await createAdminClient()
      .from("notificaciones")
      .insert({
        user_id: userId,
        tipo: aviso.tipo,
        titulo: aviso.titulo.slice(0, 120),
        cuerpo: (aviso.cuerpo ?? "").slice(0, 1000),
        enlace_url: aviso.enlace && enlaceValido(aviso.enlace) ? aviso.enlace : null,
      });
  } catch {
    // sin importancia
  }
}
