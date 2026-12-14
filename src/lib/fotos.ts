import "server-only";

import { existsSync } from "node:fs";
import path from "node:path";

// Primera foto de una dimensión (public/dimensiones/<slug>-1.jpg o .jpeg).
// Devuelve null si todavía no se subió: la pantalla usa entonces un degradado
// con el color de la dimensión, nunca una imagen inventada.
export function fotoDimension(slug: string): string | null {
  for (const ext of ["jpg", "jpeg"]) {
    if (existsSync(path.join(process.cwd(), "public", "dimensiones", `${slug}-1.${ext}`))) {
      return `/dimensiones/${slug}-1.${ext}`;
    }
  }
  return null;
}
