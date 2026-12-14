import type { RecursoKind } from "./recursos";

// Cada unidad de un curso tiene estos pasos, siempre en este orden. La persona los
// recorre uno por uno con el botón «Continuar». Un paso sin contenido no se muestra.
export type PasoClave = "introduccion" | "material" | "podcast" | "rac" | "lecturas" | "cuestionario" | "explicacion";
export type PasoConRecursos = Exclude<PasoClave, "cuestionario">;

// Nota mínima (en %) para aprobar el cuestionario y poder seguir.
export const NOTA_MINIMA = 80;
export const OPCIONES = ["A", "B", "C", "D"] as const;

export type PasoDef = {
  clave: PasoClave;
  titulo: string;
  detalle: string; // qué se carga en este paso (ayuda para quien administra)
  kinds: RecursoKind[]; // tipos de enlace que admite (el primero es el predeterminado)
  // Si el paso tiene "casillas" fijas (por ejemplo video + diapositivas), un botón por cada una.
  botones?: { kind: RecursoKind; texto: string }[];
  texto?: boolean; // el paso se escribe como texto con formato (no lleva enlaces)
  audio?: boolean; // el paso se carga subiendo un archivo de audio (no lleva enlaces)
};

export const PASOS: PasoDef[] = [
  { clave: "introduccion", titulo: "Introducción", detalle: "Video del avatar. Súbelo a YouTube y pega el enlace.", kinds: ["video"] },
  {
    clave: "material",
    titulo: "Material de desarrollo",
    detalle: "El video (enlace de YouTube) y sus diapositivas (un PDF que subes, o su enlace de Drive).",
    kinds: ["video", "presentacion"],
    botones: [
      { kind: "video", texto: "Agregar video" },
      { kind: "presentacion", texto: "Agregar diapositivas (PDF)" },
    ],
  },
  {
    clave: "podcast",
    titulo: "Podcast",
    detalle: "Sube el archivo de audio del podcast (MP3, M4A, WAV, OGG o AAC, hasta 50 MB).",
    kinds: ["audio"],
    botones: [{ kind: "audio", texto: "Subir audio" }],
    audio: true,
  },
  { clave: "rac", titulo: "RAC", detalle: "Video de YouTube: pega el enlace.", kinds: ["video"] },
  { clave: "lecturas", titulo: "Lecturas complementarias", detalle: "Enlace al documento o a la carpeta de Drive donde están las lecturas.", kinds: ["lectura", "enlace"] },
  { clave: "cuestionario", titulo: "Cuestionario", detalle: `Preguntas de opción múltiple (A, B, C, D). Para pasar se necesita ${NOTA_MINIMA}% o más.`, kinds: [] },
  { clave: "explicacion", titulo: "Explicación de las respuestas", detalle: "Escríbela aquí como un documento (negrita, listas, justificado…). Solo se ve al aprobar el cuestionario.", kinds: [], texto: true },
];

export function pasoDef(clave: string): PasoDef | undefined {
  return PASOS.find((p) => p.clave === clave);
}

export function esPasoConRecursos(valor: string): valor is PasoConRecursos {
  return PASOS.some((p) => p.clave === valor && p.clave !== "cuestionario");
}

// Los recursos sin paso (cargados antes de existir los pasos) se muestran en «Material de desarrollo».
export function pasoDeRecurso(step: string | null): PasoConRecursos {
  return step && esPasoConRecursos(step) ? step : "material";
}

export function porcentaje(correctas: number, total: number): number {
  return total > 0 ? Math.round((correctas / total) * 100) : 0;
}
