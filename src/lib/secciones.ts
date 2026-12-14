import type { NombreIcono } from "@/components/facil/iconos";

export type Seccion = {
  slug: string;
  href: string;
  titulo: string;
  resumen: string;
  icono: NombreIcono;
  color: string; // color de la tarjeta en el inicio
};

// Las secciones de contenido de PRISMA, en el orden del menú de la izquierda.
export const SECCIONES: Seccion[] = [
  { slug: "formacion", href: "/formacion", titulo: "Formación", resumen: "Cursos cortos para aprender paso a paso.", icono: "formacion", color: "#aebd52" },
  { slug: "ebooks", href: "/ebooks", titulo: "E-Books", resumen: "Lee una muestra o descarga el libro completo.", icono: "libros", color: "#9fd3c9" },
  { slug: "podcast", href: "/podcast", titulo: "Podcast", resumen: "Escucha y aprende a tu ritmo.", icono: "podcast", color: "#e8c95a" },
  { slug: "empoderamiento", href: "/empoderamiento", titulo: "Empoderamiento", resumen: "Videos que te inspiran y te dan herramientas.", icono: "video", color: "#ffb48a" },
  { slug: "global-education", href: "/global-education", titulo: "Global Education by PENSER", resumen: "El contenido de Global Education by PENSER.", icono: "globo", color: "#7fb7e6" },
  { slug: "juegos", href: "/juegos", titulo: "Juegos", resumen: "Entrena tu mente jugando.", icono: "juegos", color: "#b8a4e3" },
  { slug: "actividades", href: "/actividades", titulo: "Actividades", resumen: "Ejercicios y prácticas para cada tema.", icono: "actividades", color: "#8fd18a" },
];

export function getSeccion(slug: string): Seccion {
  const s = SECCIONES.find((x) => x.slug === slug);
  if (!s) throw new Error(`Sección desconocida: ${slug}`);
  return s;
}
