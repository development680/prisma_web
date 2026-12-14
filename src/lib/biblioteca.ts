import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { FormatoRecurso, RecursoPublico } from "./biblioteca-tipos";

type Fila = { id: string; titulo: string; descripcion: string; categoria: string; formato: string; archivo_bytes: number | null; portada_url: string | null; solo_miembros: boolean };

// Recursos publicados, en el orden que definió el equipo. Si la migración 33 todavía no se corrió, la lista queda vacía.
export async function getRecursosPublicados(): Promise<RecursoPublico[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recursos")
    .select("id, titulo, descripcion, categoria, formato, archivo_bytes, portada_url, solo_miembros")
    .eq("published", true)
    .order("position")
    .order("created_at", { ascending: false });
  if (error) return [];
  return (data as Fila[]).map((r) => ({
    id: r.id,
    titulo: r.titulo,
    descripcion: r.descripcion,
    categoria: r.categoria,
    formato: (["pdf", "word", "excel", "texto"].includes(r.formato) ? r.formato : "pdf") as FormatoRecurso,
    bytes: r.archivo_bytes,
    portada: r.portada_url,
    soloMiembros: r.solo_miembros,
  }));
}
