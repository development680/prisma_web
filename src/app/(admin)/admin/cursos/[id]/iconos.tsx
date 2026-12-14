import type { TipoBloque, TipoPaso } from "@/lib/cursos/bloques";

// Iconos de línea del editor de cursos (los del prototipo) y los colores de cada tipo de bloque y de paso.
const TRAZOS: Record<string, string> = {
  subir: "M12 19V5M6 11l6-6 6 6",
  bajar: "M12 5v14M6 13l6 6 6-6",
  copiar: "M11 9h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM5 15V6a2 2 0 0 1 2-2h8",
  borrar: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  lapiz: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  chevron: "M6 9l6 6 6-6",
  mas: "M12 5v14M5 12h14",
  ojo: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  check: "M4 12.5l5 5L20 6.5",
  subirArchivo: "M12 16V4M7 9l5-5 5 5M4 20h16",
  importar: "M4.5 4h15A1.5 1.5 0 0 1 21 5.5v3a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 8.5v-3A1.5 1.5 0 0 1 4.5 4zM4.5 14h15a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-3A1.5 1.5 0 0 1 4.5 14z",
  volver: "M19 12H5M11 6l-6 6 6 6",
  x: "M6 6l12 12M18 6L6 18",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5",
  reloj: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  etiqueta: "M3 12V4h8l10 10-8 8zM7.5 7.2a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z",
  lista: "M9 6h11M9 12h11M9 18h11M4.5 5a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM4.5 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM4.5 17a1 1 0 1 0 0 2 1 1 0 0 0 0-2z",
  personas: "M9 4.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM3 20a6 6 0 0 1 12 0M17 6.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8zM15.5 14.2A5 5 0 0 1 21 19",
  buscar: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5",
  // tipos de bloque
  texto: "M4 6h16M4 10h16M4 14h10M4 18h12",
  imagen: "M5.5 4h13A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11A2.5 2.5 0 0 1 5.5 4zM9 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM21 16l-5-5-9 9",
  video: "M6 5h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4zM10 9l5 3-5 3z",
  audio: "M9 18V5l11-2v13M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM17 13a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  pdf: "M5 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM12 16v4M8 20h8",
  archivo: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 11v6M9 14l3 3 3-3",
  boton: "M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1",
  quiz: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01",
  actividad: "M7 4h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 4V3h6v1M9 13l2 2 4-4",
};

export function Ico({ k, size = 18 }: { k: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}>
      <path d={TRAZOS[k] ?? TRAZOS.texto} />
    </svg>
  );
}

// Color de cada tipo de bloque (el mismo en la paleta, en la tarjeta del bloque y en el paso).
export const COLOR_BLOQUE: Record<TipoBloque, string> = {
  texto: "#7fb7e6",
  imagen: "#e8c95a",
  video: "#ff8a74",
  audio: "#b8a4e3",
  pdf: "#ffb48a",
  archivo: "#9fd3c9",
  boton: "#d9c7a0",
  quiz: "#aebd52",
  actividad: "#e39bb6",
};

// Cómo se ve cada tipo de paso en la estructura: ícono y color.
export const VISUAL_PASO: Record<TipoPaso, { icono: string; color: string }> = {
  Evaluación: { icono: "quiz", color: COLOR_BLOQUE.quiz },
  Video: { icono: "video", color: COLOR_BLOQUE.video },
  Audio: { icono: "audio", color: COLOR_BLOQUE.audio },
  Presentación: { icono: "pdf", color: COLOR_BLOQUE.pdf },
  Recurso: { icono: "archivo", color: COLOR_BLOQUE.archivo },
  Actividad: { icono: "actividad", color: COLOR_BLOQUE.actividad },
  Artículo: { icono: "texto", color: COLOR_BLOQUE.texto },
};
