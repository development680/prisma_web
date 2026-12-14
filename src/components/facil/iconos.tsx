// Íconos grandes y simples de la versión fácil. Siempre acompañan a un texto.
type Props = { size?: number };

function Base({ size = 28, children }: Props & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const IconoInicio = (p: Props) => (
  <Base {...p}>
    <path d="M3 11.5 12 4l9 7.5" />
    <path d="M5.5 10v9.5h13V10" />
    <path d="M10 19.5v-5h4v5" />
  </Base>
);
export const IconoFormaciones = (p: Props) => (
  <Base {...p}>
    <path d="M2.5 9 12 4.5 21.5 9 12 13.5z" />
    <path d="M6.5 11.2v4.6c0 1.1 2.5 2.7 5.5 2.7s5.5-1.6 5.5-2.7v-4.6" />
    <path d="M21.5 9v5" />
  </Base>
);
export const IconoLibros = (p: Props) => (
  <Base {...p}>
    <path d="M4.5 4.5h10a3 3 0 0 1 3 3v12h-10a3 3 0 0 1-3-3z" />
    <path d="M17.5 7.5h2v12h-2" />
    <path d="M8 9h6M8 12.5h6" />
  </Base>
);
export const IconoActividades = (p: Props) => (
  <Base {...p}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
    <path d="M17 13.5v7M13.5 17h7" />
  </Base>
);
export const IconoFlecha = ({ size = 24, dir = "right" }: Props & { dir?: "left" | "right" }) => (
  <Base size={size}>
    <path d={dir === "right" ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
  </Base>
);
export const IconoVolver = (p: Props) => (
  <Base {...p}>
    <path d="M10 5l-7 7 7 7" />
    <path d="M3 12h18" />
  </Base>
);
export const IconoCheck = (p: Props) => (
  <Base {...p}>
    <path d="M5 12.5 10 17.5 19 7" />
  </Base>
);
export const IconoReloj = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Base>
);
export const IconoPlay = (p: Props) => (
  <Base {...p}>
    <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
  </Base>
);
export const IconoPersona = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="8.5" r="3.6" />
    <path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6" />
  </Base>
);

export const IconoPerfil = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="8.5" r="3.8" />
    <path d="M4.5 20c.7-3.8 3.6-6 7.5-6s6.8 2.2 7.5 6" />
  </Base>
);
export const IconoLetra = (p: Props) => (
  <Base {...p}>
    <path d="M3.5 19 9 5l5.5 14M5.5 14h7" />
    <path d="M15.5 19l3-8 3 8M16.7 16.5h3.6" />
  </Base>
);
export const IconoMembresia = (p: Props) => (
  <Base {...p}>
    <path d="M12 3.5 14.6 9l5.9.7-4.4 4 1.2 5.8L12 16.6 6.7 19.5l1.2-5.8-4.4-4L9.4 9z" />
  </Base>
);
export const IconoProgreso = (p: Props) => (
  <Base {...p}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Base>
);
export const IconoCandado = (p: Props) => (
  <Base {...p}>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2.5" />
  </Base>
);
export const IconoSalir = (p: Props) => (
  <Base {...p}>
    <path d="M10 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10" />
    <path d="M14.5 8 19 12l-4.5 4M19 12H9.5" />
  </Base>
);
export const IconoAfuera = (p: Props) => (
  <Base {...p}>
    <path d="M14 4.5h5.5V10M19.5 4.5 11 13" />
    <path d="M18 14v4a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2H10" />
  </Base>
);

export const IconoPodcast = (p: Props) => (
  <Base {...p}>
    <rect x="9" y="3.5" width="6" height="11" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5M8.5 20.5h7" />
  </Base>
);
export const IconoVideo = (p: Props) => (
  <Base {...p}>
    <rect x="3" y="5.5" width="18" height="13" rx="3" />
    <path d="M10.2 9.4v5.2l4.4-2.6z" fill="currentColor" />
  </Base>
);
export const IconoGlobo = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.2 3.6 8.5S14.4 18.1 12 20.5C9.6 18.1 8.4 15.3 8.4 12S9.6 5.9 12 3.5z" />
  </Base>
);
export const IconoJuegos = (p: Props) => (
  <Base {...p}>
    <path d="M7.5 8h9a4.5 4.5 0 0 1 4.4 5.4l-.6 3a2.4 2.4 0 0 1-4.2 1.1L14 16h-4l-2.1 1.5a2.4 2.4 0 0 1-4.2-1.1l-.6-3A4.5 4.5 0 0 1 7.5 8z" />
    <path d="M8 10.8v3M6.5 12.3h3M15.8 11.2h.01M17.8 13.2h.01" />
  </Base>
);
export const IconoMenu = (p: Props) => (
  <Base {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Base>
);
export const IconoCerrar = (p: Props) => (
  <Base {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Base>
);

export type NombreIcono = "inicio" | "formacion" | "libros" | "podcast" | "video" | "globo" | "juegos" | "actividades";

// Íconos de las secciones del menú, por nombre.
export function IconoSeccion({ nombre, size = 28 }: { nombre: NombreIcono; size?: number }) {
  switch (nombre) {
    case "inicio":
      return <IconoInicio size={size} />;
    case "formacion":
      return <IconoFormaciones size={size} />;
    case "libros":
      return <IconoLibros size={size} />;
    case "podcast":
      return <IconoPodcast size={size} />;
    case "video":
      return <IconoVideo size={size} />;
    case "globo":
      return <IconoGlobo size={size} />;
    case "juegos":
      return <IconoJuegos size={size} />;
    case "actividades":
      return <IconoActividades size={size} />;
  }
}

export const IconoSol = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Base>
);
export const IconoLuna = (p: Props) => (
  <Base {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </Base>
);
export const IconoCampana = (p: Props) => (
  <Base {...p}>
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10 21a2 2 0 0 0 4 0" />
  </Base>
);

export const IconoAdmin = (p: Props) => (
  <Base {...p}>
    <path d="M12 3.5 19 6v5.5c0 4.2-2.8 7.4-7 9-4.2-1.6-7-4.8-7-9V6z" />
    <path d="M9 12l2.2 2.2L15.2 10" />
  </Base>
);

export const IconoBuscar = (p: Props) => (
  <Base {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </Base>
);
export const IconoLista = (p: Props) => (
  <Base {...p}>
    <path d="M4 6h16M4 12h16M4 18h10" />
  </Base>
);
