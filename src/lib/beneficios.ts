// Beneficios de cada modalidad de acompañamiento que se piden dentro de PRISMA (ver lib/filantropia.ts para los textos).
// Sin "server-only": son constantes y funciones puras que usan el servidor y la pantalla.
import type { PlanId } from "@/lib/membresia";

// Cupo mensual de e-books completos: Follower Support elige 2 cada mes; Partner y Philanthropist, todos.
export const CUPO_EBOOKS: Record<PlanId, number | null> = { esencial: 2, plus: null, premium: null };

export type TipoBeneficio =
  | "descuento_diplomado"
  | "descuento_congreso"
  | "in_memoriam"
  | "estudiante_destacado"
  | "profesor_destacado"
  | "toda_una_vida"
  | "cvlac"
  | "banco_expertos";

export type EstadoSolicitud = "pendiente" | "en_revision" | "aprobada" | "rechazada";

export type DefBeneficio = {
  tipo: TipoBeneficio;
  titulo: string;
  /** Qué se pide en el formulario. */
  ayuda: string;
  /** Etiqueta del campo «nombre»: a quién se postula o su propio nombre. */
  campoNombre: string;
  campoDetalle: string;
  /** Cuántas solicitudes (que no hayan sido rechazadas) puede tener por modalidad; null = sin tope; 0 = no incluido. */
  limite: Record<PlanId, number | null>;
};

export const BENEFICIOS: DefBeneficio[] = [
  {
    tipo: "descuento_diplomado",
    titulo: "Descuento en Diplomados Internacionales",
    ayuda: "Follower Support tiene 10% de descuento; Partner y Philanthropist Support, 50%. El equipo de PENSER te responde con tu código.",
    campoNombre: "Diplomado que te interesa",
    campoDetalle: "Cuéntanos cuál diplomado quieres y para cuándo.",
    limite: { esencial: null, plus: null, premium: null },
  },
  {
    tipo: "descuento_congreso",
    titulo: "Descuento en el Congreso Mundial PENSER",
    ayuda: "Sirve para ponente y para asistente: 10% con Follower Support, 50% con Partner y Philanthropist Support.",
    campoNombre: "Tu nombre completo",
    campoDetalle: "Dinos si participarás como ponente o como asistente.",
    limite: { esencial: null, plus: null, premium: null },
  },
  {
    tipo: "in_memoriam",
    titulo: "Homenaje In Memoriam",
    ayuda: "Postula a un ser querido fallecido para el homenaje póstumo de PENSER.",
    campoNombre: "Nombre de tu ser querido",
    campoDetalle: "Cuéntanos quién fue y por qué merece este homenaje.",
    limite: { esencial: 0, plus: 1, premium: 1 },
  },
  {
    tipo: "estudiante_destacado",
    titulo: "Reconocimiento al Estudiante Latinoamericano Destacado",
    ayuda: "Partner Support puede postular un estudiante; Philanthropist Support, dos o más.",
    campoNombre: "Nombre del estudiante",
    campoDetalle: "Institución, país y por qué destaca.",
    limite: { esencial: 0, plus: 1, premium: null },
  },
  {
    tipo: "profesor_destacado",
    titulo: "Reconocimiento al Profesor Latinoamericano Destacado",
    ayuda: "Partner Support puede postular un profesor; Philanthropist Support, dos o más.",
    campoNombre: "Nombre del profesor",
    campoDetalle: "Institución, país y por qué destaca.",
    limite: { esencial: 0, plus: 1, premium: null },
  },
  {
    tipo: "toda_una_vida",
    titulo: "Reconocimiento a toda una vida",
    ayuda: "Partner Support puede nominar a una persona; Philanthropist Support, a dos o más.",
    campoNombre: "Nombre de la persona",
    campoDetalle: "Su trayectoria y por qué merece este reconocimiento.",
    limite: { esencial: 0, plus: 1, premium: null },
  },
  {
    tipo: "cvlac",
    titulo: "Tu CVLAC Penser",
    ayuda: "Tu hoja de vida visible en el sitio de PENSER para ser consultada por instituciones de todo el mundo.",
    campoNombre: "Tu nombre completo",
    campoDetalle: "Escribe un resumen de tu trayectoria o un enlace a tu hoja de vida.",
    limite: { esencial: 0, plus: 1, premium: 1 },
  },
  {
    tipo: "banco_expertos",
    titulo: "Banco de Expertos PENSER",
    ayuda: "Integra el Banco de Expertos para dar conferencias y ponencias transmitidas en medios institucionales.",
    campoNombre: "Tu nombre completo",
    campoDetalle: "Tu área de experiencia y los temas que podrías presentar.",
    limite: { esencial: 0, plus: 1, premium: 1 },
  },
];

export const BENEFICIO_POR_TIPO: Record<TipoBeneficio, DefBeneficio> = Object.fromEntries(BENEFICIOS.map((b) => [b.tipo, b])) as Record<TipoBeneficio, DefBeneficio>;

export const ESTADO_TEXTO: Record<EstadoSolicitud, string> = {
  pendiente: "Recibida",
  en_revision: "En revisión",
  aprobada: "Aprobada",
  rechazada: "No aprobada",
};

// Tope de solicitudes abiertas a la vez por persona (evita que se llene el buzón del equipo).
export const MAX_ABIERTAS = 10;

export function esTipoBeneficio(v: unknown): v is TipoBeneficio {
  return typeof v === "string" && v in BENEFICIO_POR_TIPO;
}
