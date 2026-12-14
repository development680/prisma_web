// Archivos que se pueden subir a un curso, por tipo de bloque. Lo comparten el navegador (para avisar antes de subir)
// y el servidor (que es quien decide de verdad).

export type DestinoArchivo = "miniatura" | "imagen" | "audio" | "pdf" | "archivo";

export const IMAGENES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const AUDIOS: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
};
export const ARCHIVOS: Record<string, string> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "text/plain": "txt",
  "text/csv": "csv",
  "application/zip": "zip",
};

// Todo lo que acepta el almacenamiento de los cursos.
export const TIPOS_SUBIDA: Record<string, string> = { ...IMAGENES, ...AUDIOS, ...ARCHIVOS };

export const REGLAS_SUBIDA: Record<DestinoArchivo, { tipos: Record<string, string>; maxMB: number; mal: string }> = {
  miniatura: { tipos: IMAGENES, maxMB: 5, mal: "La imagen debe ser JPG, PNG o WEBP." },
  imagen: { tipos: IMAGENES, maxMB: 5, mal: "La imagen debe ser JPG, PNG o WEBP." },
  audio: { tipos: AUDIOS, maxMB: 50, mal: "El audio debe ser MP3, M4A, WAV, OGG o AAC." },
  pdf: { tipos: { "application/pdf": "pdf" }, maxMB: 50, mal: "La presentación debe ser un archivo PDF." },
  archivo: { tipos: ARCHIVOS, maxMB: 50, mal: "El archivo debe ser PDF, Word, Excel, PowerPoint, texto, CSV o ZIP." },
};

// Algunos navegadores no informan el tipo del archivo: se deduce por su extensión.
export function tipoDeArchivo(nombre: string, tipoDelNavegador: string, destino: DestinoArchivo): string {
  const tipos = REGLAS_SUBIDA[destino].tipos;
  if (tipoDelNavegador && tipos[tipoDelNavegador]) return tipoDelNavegador;
  const ext = nombre.split(".").pop()?.toLowerCase() ?? "";
  return Object.entries(tipos).find(([, e]) => e === ext)?.[0] ?? tipoDelNavegador;
}

export const tamanoLegible = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
