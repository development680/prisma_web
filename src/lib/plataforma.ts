import type { NombreIco } from "@/components/plataforma/Ico";

// Secciones de la plataforma, con el color y el ícono que usan en el menú y en su encabezado.
export type Ruta = { id: string; href: string; titulo: string; icono: NombreIco; color: string };

export const RUTAS = {
  inicio: { id: "inicio", href: "/", titulo: "Inicio", icono: "inicio", color: "#aebd52" },
  dimensiones: { id: "dimensiones", href: "/dimensiones", titulo: "Dimensiones", icono: "dims", color: "#aebd52" },
  empoderamiento: { id: "empoderamiento", href: "/empoderamiento", titulo: "Empoderamiento", icono: "video", color: "#b8a4e3" },
  global: { id: "global", href: "/global-education", titulo: "Global Education by PENSER", icono: "mundo", color: "#ffb48a" },
  juegos: { id: "juegos", href: "/juegos", titulo: "Juegos", icono: "juego", color: "#7fb7e6" },
  comunidad: { id: "comunidad", href: "/comunidad", titulo: "Comunidad y eventos", icono: "comunidad", color: "#ff8a74" },
  formacion: { id: "formacion", href: "/formacion", titulo: "Formación", icono: "formacion", color: "#e8c95a" },
  ebooks: { id: "ebooks", href: "/ebooks", titulo: "E-Books", icono: "libro", color: "#7fb7e6" },
  podcast: { id: "podcast", href: "/podcast", titulo: "Podcast", icono: "mic", color: "#e39bb6" },
  recursos: { id: "recursos", href: "/recursos", titulo: "Recursos", icono: "recurso", color: "#9fd3c9" },
  "mis-cursos": { id: "mis-cursos", href: "/mis-cursos", titulo: "Mis cursos", icono: "mis", color: "#9fd3c9" },
  membresia: { id: "membresia", href: "/membresia", titulo: "Hazte miembro", icono: "etiqueta", color: "#e8c95a" },
  contribuciones: { id: "contribuciones", href: "/contribuciones", titulo: "Mis contribuciones", icono: "etiqueta", color: "#9fd3c9" },
  beneficios: { id: "beneficios", href: "/beneficios", titulo: "Mis beneficios", icono: "corona", color: "#e8c95a" },
  espectro: { id: "espectro", href: "/espectro", titulo: "Mi espectro", icono: "espectro", color: "#aebd52" },
} satisfies Record<string, Ruta>;

export type IdRuta = keyof typeof RUTAS;

export type EntradaMenu =
  | { tipo: "enlace"; ruta: Ruta }
  | { tipo: "grupo"; clase: "abierto" | "miembros"; titulo: string; rutas: Ruta[] }
  | { tipo: "sub"; texto: string };

// Orden y grupos de la barra lateral (igual que en el diseño).
export const MENU: EntradaMenu[] = [
  { tipo: "enlace", ruta: RUTAS.inicio },
  {
    tipo: "grupo",
    clase: "abierto",
    titulo: "Acceso abierto",
    rutas: [RUTAS.dimensiones, RUTAS.empoderamiento, RUTAS.juegos, RUTAS.comunidad, RUTAS.recursos],
  },
  {
    tipo: "grupo",
    clase: "miembros",
    titulo: "Exclusivo para miembros",
    rutas: [RUTAS.formacion, RUTAS.ebooks, RUTAS.podcast],
  },
  { tipo: "sub", texto: "MI ESPACIO" },
  { tipo: "enlace", ruta: RUTAS["mis-cursos"] },
  { tipo: "enlace", ruta: RUTAS.membresia },
  { tipo: "enlace", ruta: RUTAS.beneficios },
  { tipo: "enlace", ruta: RUTAS.contribuciones },
  { tipo: "enlace", ruta: RUTAS.espectro },
];

// Colores de las 10 dimensiones, en el mismo orden que DIMENSIONS.
export const COLORES_DIMENSION = ["#aebd52", "#9fd3c9", "#ffb48a", "#e8c95a", "#b8a4e3", "#7fb7e6", "#e39bb6", "#8fd18a", "#ff8a74", "#d9c7a0"];

// Colores para agrupar (series de videos, destinos...) cuando el contenido no trae uno propio.
export const COLORES_SERIE = ["#b8a4e3", "#7fb7e6", "#ffb48a", "#8fd18a", "#e39bb6", "#e8c95a", "#9fd3c9", "#aebd52"];

// Qué ruta del menú queda marcada según la dirección actual (las pantallas de detalle marcan su sección).
export function rutaActiva(pathname: string): Ruta | null {
  if (pathname === "/") return RUTAS.inicio;
  const prefijos: [string, Ruta][] = [
    ["/dimensiones", RUTAS.dimensiones],
    ["/actividades", RUTAS.dimensiones],
    ["/empoderamiento", RUTAS.empoderamiento],
    ["/global-education", RUTAS.global],
    ["/juegos", RUTAS.juegos],
    ["/comunidad", RUTAS.comunidad],
    ["/formacion", RUTAS.formacion],
    ["/ebooks", RUTAS.ebooks],
    ["/podcast", RUTAS.podcast],
    ["/recursos", RUTAS.recursos],
    ["/mis-cursos", RUTAS["mis-cursos"]],
    ["/membresia", RUTAS.membresia],
    ["/perfil/membresia", RUTAS.membresia],
    ["/beneficios", RUTAS.beneficios],
    ["/contribuciones", RUTAS.contribuciones],
    ["/espectro", RUTAS.espectro],
  ];
  const hallada = prefijos.find(([p]) => pathname === p || pathname.startsWith(`${p}/`));
  return hallada ? hallada[1] : null;
}

// ¿Se publicó en los últimos `dias` días? (para la etiqueta "Nuevo")
export function esReciente(fecha: string, dias = 30): boolean {
  return Date.now() - new Date(fecha).getTime() < dias * 864e5;
}
