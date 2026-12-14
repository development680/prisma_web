// Actividades calificadas de los cursos. Sin "server-only": lo usan el panel y la pantalla de la persona.

// Un criterio de la rúbrica: niveles[0] describe el nivel 5 (el mejor) … niveles[4] el nivel 1.
export type Criterio = { nombre: string; niveles: string[] };
export const NIVELES = [5, 4, 3, 2, 1] as const;
export const MAX_CRITERIOS = 8;

export type TipoActividad = "documento" | "video";

export type Evaluacion = {
  criterios: { nombre: string; nota: number; comentario: string }[];
  fortalezas: string[];
  mejoras: string[];
  retroalimentacion: string;
};

export type ActividadAdmin = {
  id: string;
  title: string;
  tipo: TipoActividad;
  consigna: string;
  criterios: Criterio[];
  notaAprobacion: number;
  maxIntentos: number;
  usaIa: boolean;
  activa: boolean;
  position: number;
  porCalificar: number;
};

export const notaMaxima = (criterios: Criterio[]) => criterios.length * 5;

// Nota para aprobar que se propone al crear (80 % de la máxima, como en PENSER: 20 de 25).
export const notaSugerida = (criterios: number) => Math.ceil(criterios * 5 * 0.8);

export const MAX_ENTREGA_MB = 15;
export const EXTENSIONES_ENTREGA: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export function extensionDeEntrega(nombre: string): string {
  return nombre.split(".").pop()?.toLowerCase() ?? "";
}

// Revisa los criterios que llegan del navegador y los deja limpios (o devuelve el motivo del rechazo).
export function limpiarCriterios(raw: unknown): Criterio[] | string {
  if (!Array.isArray(raw)) return "La rúbrica no es válida.";
  if (raw.length === 0) return "Agrega al menos un criterio a la rúbrica.";
  if (raw.length > MAX_CRITERIOS) return `La rúbrica admite hasta ${MAX_CRITERIOS} criterios.`;
  const salida: Criterio[] = [];
  for (const c of raw) {
    const nombre = typeof c?.nombre === "string" ? c.nombre.trim().slice(0, 120) : "";
    if (!nombre) return "Cada criterio necesita un nombre.";
    const niveles = Array.isArray(c?.niveles) ? c.niveles.slice(0, 5).map((n: unknown) => (typeof n === "string" ? n.trim().slice(0, 400) : "")) : [];
    while (niveles.length < 5) niveles.push("");
    salida.push({ nombre, niveles });
  }
  return salida;
}
