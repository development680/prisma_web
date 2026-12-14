// Dirección de PRISMA (el sitio principal). Las compras de libros, la membresía
// y el perfil viven allá; este sitio solo enlaza a esas pantallas.
const BASE = (process.env.NEXT_PUBLIC_PRISMA_URL ?? "").trim().replace(/\/$/, "");

export function prismaUrl(ruta: string): string | null {
  return BASE ? `${BASE}${ruta}` : null;
}
