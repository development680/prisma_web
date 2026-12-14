import type { Revision } from "./calificar";

// Lo que recibe el reproductor de una unidad: ya revisado y sin ninguna respuesta correcta.
export type PreguntaPublica = { id: string; question: string; options: string[] };

export type BloqueFacil =
  | { id: string; tipo: "texto"; html: string }
  | { id: string; tipo: "imagen"; url: string; alt: string; pie: string }
  | { id: string; tipo: "video"; videoId: string; embed: string; titulo: string }
  | { id: string; tipo: "audio"; url: string; titulo: string }
  | { id: string; tipo: "pdf"; embed: string; abrir: string; titulo: string; nombre: string; descargar: boolean }
  | { id: string; tipo: "archivo"; url: string; nombre: string; tamano: number; descripcion: string }
  | { id: string; tipo: "boton"; texto: string; url: string; nueva: boolean }
  | { id: string; tipo: "quiz"; preguntas: PreguntaPublica[]; minimo: number; intentos: number; mezclar: boolean; mostrar: boolean; aprobado: boolean; mejorNota: number | null; usados: number }
  | { id: string; tipo: "actividad"; titulo: string; texto: string; href: string };

export type PasoFacil = {
  id: string;
  titulo: string;
  icono: string; // clave del icono según lo que tiene el paso
  bloques: BloqueFacil[];
  quiz: boolean; // el paso tiene un cuestionario
  aprobado: boolean; // sin cuestionario, o ya aprobado
};

export type { Revision };
