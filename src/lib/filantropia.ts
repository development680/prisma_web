// Textos de «Hazte miembro» según el documento «Modificaciones en la presentación de las membresías» de PENSER.
// Lenguaje: se habla de contribución (no de pago), de filantropía y de modalidades de acompañamiento (no de planes).
// Los precios y reglas reales salen de lib/membresia.ts; aquí solo está lo que se dice. Los identificadores internos de
// los planes (esencial / plus / premium) no cambian: solo el nombre que ve la persona.
import type { PlanId } from "@/lib/membresia";

export type TextoModalidad = {
  nombre: string;
  /** Frase corta bajo el precio. */
  tag: string;
  badge?: string;
  /** Beneficios en procesos académicos (con la gratitud como encabezado). */
  beneficios: string[];
  plataformaTitulo: string;
  plataforma: string[];
};

const PLATAFORMA_TODO = [
  "Todas las ponencias de profesores expertos",
  "Todos los Penser Tools para integrar la tecnología y la inteligencia artificial",
  "Todos los episodios de Global Education, el espacio de aprendizaje a través del mundo",
  "Todas las formaciones Elite Certification",
  "Todos los e-books para descargar completos",
  "Todos los episodios de podcast educativos de preferencia",
  "Todos los recursos para descargar completos (handbooks, guías y manuales)",
];

const PERFIL = [
  "Tener tu CVLAC Penser (hoja de vida visible en el sitio de PENSER para ser consultada por instituciones de todo el mundo)",
  "Integrar el Banco de Expertos PENSER para impartir conferencias y ponencias transmitidas en medios institucionales",
];

const PLATAFORMA_TITULO_TODO = "En la plataforma PENSER tendrás acceso a todos los contenidos, de forma ilimitada:";

export const GRATITUD = "En gratitud por acompañar las causas educativas que promovemos en América Latina, obtendrás los siguientes beneficios:";

export const MODALIDADES: Record<PlanId, TextoModalidad> = {
  esencial: {
    nombre: "Follower Support",
    tag: "Acompañamiento esencial",
    beneficios: ["10% de descuento en Diplomados Internacionales", "10% de descuento en el Congreso Mundial PENSER (ponente y asistente)"],
    plataformaTitulo: "En la plataforma PENSER tendrás acceso a:",
    plataforma: [
      "Todas las ponencias de profesores expertos",
      "Todos los Penser Tools para integrar la tecnología y la inteligencia artificial",
      "Todos los episodios de Global Education, el espacio de aprendizaje a través del mundo",
      "Una formación Elite Certification",
      "Dos e-books para descargar completos",
      "Tres episodios de podcast educativos de preferencia",
      "Cinco recursos para descargar completos (handbooks, guías y manuales)",
    ],
  },
  plus: {
    nombre: "Partner Support",
    tag: "Acceso a todo el catálogo",
    badge: "Recomendado",
    beneficios: [
      "50% de descuento en Diplomados Internacionales",
      "50% de descuento en el Congreso Mundial PENSER (ponente y asistente)",
      "Postular un ser querido fallecido al homenaje In Memoriam",
      "Postular un estudiante al Reconocimiento al Estudiante Latinoamericano Destacado",
      "Postular a un profesor al Reconocimiento al Profesor Latinoamericano Destacado",
      "Nominar a una persona al Reconocimiento a toda una vida",
      ...PERFIL,
    ],
    plataformaTitulo: PLATAFORMA_TITULO_TODO,
    plataforma: PLATAFORMA_TODO,
  },
  premium: {
    nombre: "Philanthropist Support",
    tag: "Máximo acompañamiento",
    badge: "Máximo apoyo",
    beneficios: [
      "50% de descuento en Diplomados Internacionales",
      "50% de descuento en el Congreso Mundial PENSER (ponente y asistente)",
      "Postular un ser querido fallecido al homenaje In Memoriam",
      "Postular dos o más estudiantes al Reconocimiento al Estudiante Latinoamericano Destacado",
      "Postular dos o más profesores al Reconocimiento al Profesor Latinoamericano Destacado",
      "Nominar dos o más personas al Reconocimiento a toda una vida",
      ...PERFIL,
    ],
    plataformaTitulo: PLATAFORMA_TITULO_TODO,
    plataforma: PLATAFORMA_TODO,
  },
};

/** Presentación del programa (lado izquierdo de «Hazte miembro»). */
export const PROGRAMA = {
  titulo: "Hazte miembro",
  parrafos: [
    "El programa de filantropía individual de PENSER es un eje dinamizador para la mejora de la calidad educativa en América Latina, enfocándose en comunidades que así lo requieren y promoviendo la equidad y la inclusión. A través de acciones concretas, buscamos proporcionar oportunidades educativas de calidad, fortalecer la capacitación docente, fomentar la investigación educativa y establecer alianzas estratégicas para maximizar el impacto en el campo educativo en torno a la formación integral de niños y jóvenes, los procesos educativos sistémicos y la andragogía holística.",
    "Este programa está diseñado para individuos que quieran apoyar y acompañar de manera periódica y sistemática las funciones que desarrolla PENSER en el mundo, y de manera particular las acciones que emprendemos en América Latina.",
  ],
  gratitud: "Para las personas que apoyan las causas educativas que promueve PENSER en América Latina, en muestra de gratitud les brindaremos diversos beneficios.",
  plataformaTitulo: "Acceso a la plataforma PENSER, donde se encontrarán:",
  plataforma: [
    "Ponencias de profesores expertos",
    "Penser Tools para integrar la tecnología y la inteligencia artificial",
    "Global Education, el espacio de aprendizaje a través del mundo",
    "Formaciones al más alto nivel (incluye certificación)",
    "E-books alrededor de temáticas contemporáneas",
    "Numerosos podcasts en el ámbito educativo",
    "Recursos educativos como handbooks, guías y manuales",
  ],
  academicosTitulo: "Beneficios en procesos académicos, como:",
  academicos: [
    "Descuento en Diplomados Internacionales",
    "Descuento en el Congreso Mundial PENSER (ponente y asistente)",
    "Homenaje póstumo a un ser querido",
    "Postular a estudiantes al Reconocimiento al Estudiante Latinoamericano Destacado",
    "Postular a profesores al Reconocimiento al Profesor Latinoamericano Destacado",
    "Nominar al Reconocimiento a toda una vida",
    "Tener su CVLAC Penser (hoja de vida visible en el sitio de PENSER para ser consultada por instituciones de todo el mundo)",
    "Integrar el Banco de Expertos PENSER para impartir conferencias y ponencias transmitidas en medios institucionales",
  ],
  llamado: "Únete a nuestra red de filántropos alrededor del mundo",
  modalidadesTitulo: "Modalidades de acompañamiento",
};
