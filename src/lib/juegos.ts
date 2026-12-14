// Los juegos de la sección "Juegos" (son los mismos de PRISMA, con el mismo avance).
export type Juego = {
  slug: "secuencia-de-gemas" | "reto-de-memoria" | "desafio-del-dia";
  titulo: string;
  etiqueta: string;
  resumen: string;
};

export const JUEGOS: Juego[] = [
  {
    slug: "secuencia-de-gemas",
    titulo: "Secuencia de gemas",
    etiqueta: "Memoria y atención",
    resumen: "Observa cómo se encienden las gemas y repite el mismo orden. Cada ronda suma una más.",
  },
  {
    slug: "reto-de-memoria",
    titulo: "Reto de memoria",
    etiqueta: "Memoria rápida",
    resumen: "Observa unos objetos con calma y responde preguntas sobre ellos.",
  },
  {
    slug: "desafio-del-dia",
    titulo: "Desafío del día",
    etiqueta: "Un ejercicio nuevo cada día",
    resumen: "Un pequeño ejercicio mental distinto cada día, con tu racha de la semana.",
  },
];

export function getJuego(slug: string): Juego | undefined {
  return JUEGOS.find((j) => j.slug === slug);
}
