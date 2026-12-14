import "server-only";

import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Criterio, Evaluacion, TipoActividad } from "@/lib/actividades-tipos";

export type EntregaVista = {
  id: string;
  intento: number;
  estado: "en_revision" | "calificada";
  puntaje: number | null;
  aprobada: boolean | null;
  archivoNombre: string | null;
  enlace: string | null;
  evaluacion: Evaluacion | null;
  creada: string;
};

export type ActividadVista = {
  id: string;
  title: string;
  tipo: TipoActividad;
  consigna: string;
  criterios: Criterio[];
  notaAprobacion: number;
  maxIntentos: number;
  entregas: EntregaVista[];
  aprobada: boolean;
  enRevision: boolean;
  puedeEntregar: boolean;
};

export type DatosActividades = {
  conSesion: boolean;
  actividades: ActividadVista[];
  certificado: { codigo: string } | null;
  unidadesHechas: number;
  unidadesTotal: number;
};

// Las actividades de un curso con lo que ha entregado la persona que tiene la sesión iniciada.
export async function getActividadesCurso(cursoId: string): Promise<DatosActividades | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: acts } = await supabase
    .from("course_activities")
    .select("id, title, tipo, consigna, criterios, nota_aprobacion, max_intentos")
    .eq("course_id", cursoId)
    .eq("activa", true)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (!acts || acts.length === 0) return null;

  const { data: unidades } = await supabase.from("course_lessons").select("id").eq("course_id", cursoId);
  const idsUni = (unidades ?? []).map((u) => u.id as string);

  let entregas: Record<string, unknown>[] = [];
  let hechas = 0;
  let certificado: { codigo: string } | null = null;
  if (user) {
    const [e, p, c] = await Promise.all([
      supabase.from("course_submissions").select("id, activity_id, intento, estado, puntaje, aprobada, archivo_nombre, enlace, evaluacion, created_at").eq("user_id", user.id).in("activity_id", acts.map((a) => a.id)).order("intento", { ascending: true }),
      idsUni.length ? supabase.from("lesson_progress").select("lesson_id").eq("user_id", user.id).in("lesson_id", idsUni) : Promise.resolve({ data: [] }),
      // El certificado se lee con la llave del servidor porque la persona ya fue identificada arriba.
      createAdminClient().from("certificates").select("codigo").eq("user_id", user.id).eq("course_id", cursoId).maybeSingle(),
    ]);
    entregas = (e.data ?? []) as Record<string, unknown>[];
    hechas = (p.data ?? []).length;
    certificado = c.data ? { codigo: c.data.codigo as string } : null;
  }

  const actividades: ActividadVista[] = acts.map((a) => {
    const suyas: EntregaVista[] = entregas
      .filter((x) => x.activity_id === a.id)
      .map((x) => ({
        id: x.id as string,
        intento: x.intento as number,
        estado: x.estado as EntregaVista["estado"],
        puntaje: (x.puntaje as number | null) ?? null,
        aprobada: (x.aprobada as boolean | null) ?? null,
        archivoNombre: (x.archivo_nombre as string | null) ?? null,
        enlace: (x.enlace as string | null) ?? null,
        evaluacion: (x.evaluacion as Evaluacion | null) ?? null,
        creada: x.created_at as string,
      }));
    const aprobada = suyas.some((x) => x.aprobada);
    const enRevision = suyas.some((x) => x.estado === "en_revision");
    return {
      id: a.id as string,
      title: a.title as string,
      tipo: a.tipo as TipoActividad,
      consigna: (a.consigna as string) ?? "",
      criterios: (a.criterios as Criterio[]) ?? [],
      notaAprobacion: a.nota_aprobacion as number,
      maxIntentos: a.max_intentos as number,
      entregas: suyas,
      aprobada,
      enRevision,
      puedeEntregar: !!user && !aprobada && !enRevision && ((a.max_intentos as number) === 0 || suyas.length < (a.max_intentos as number)),
    };
  });
  return { conSesion: !!user, actividades, certificado, unidadesHechas: hechas, unidadesTotal: idsUni.length };
}
