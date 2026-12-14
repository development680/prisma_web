// Biblioteca de recursos descargables (guías y plantillas). Tipos y reglas que usan el panel y la página pública.
// No lleva "server-only": el panel (navegador) también lo importa.

export type FormatoRecurso = "pdf" | "word" | "excel" | "texto";

export const FORMATOS: { valor: FormatoRecurso; nombre: string; extensiones: string[] }[] = [
  { valor: "pdf", nombre: "PDF", extensiones: ["pdf"] },
  { valor: "word", nombre: "Word", extensiones: ["doc", "docx"] },
  { valor: "excel", nombre: "Excel", extensiones: ["xls", "xlsx", "csv"] },
  { valor: "texto", nombre: "Texto", extensiones: ["txt"] },
];

// Tipo MIME que se le pone al archivo al subirlo (el navegador a veces no lo reconoce, sobre todo en Word y Excel).
export const MIME_POR_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  txt: "text/plain",
};

export const MAX_ARCHIVO_MB = 50;

export function extensionDe(nombre: string): string {
  return nombre.split(".").pop()?.toLowerCase() ?? "";
}

export function formatoDeExtension(ext: string): FormatoRecurso | null {
  return FORMATOS.find((f) => f.extensiones.includes(ext))?.valor ?? null;
}

export const nombreFormato = (f: string) => FORMATOS.find((x) => x.valor === f)?.nombre ?? "Archivo";

export function tamanoLegible(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

// Lo que ve cada persona (sin la ruta del archivo: esa nunca sale del servidor).
export type RecursoPublico = {
  id: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  formato: FormatoRecurso;
  bytes: number | null;
  portada: string | null;
  soloMiembros: boolean;
};

export type RecursoAdmin = RecursoPublico & {
  archivoNombre: string;
  archivoPath: string;
  position: number;
  published: boolean;
};
