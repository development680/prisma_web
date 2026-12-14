import type { Metadata } from "next";
import { getAllNovedades } from "@/lib/admin/novedades-actions";
import { getAllOfertas } from "@/lib/novedades/ofertas-actions";
import { getAllLibros } from "@/lib/novedades/libros-actions";
import { requireStaff } from "@/lib/admin/guard";
import { NovedadesClient } from "./NovedadesClient";

export const metadata: Metadata = { title: "Novedades | Panel admin Prisma" };

export default async function AdminNovedadesPage() {
  const { rol } = await requireStaff();
  // Quien edita novedades no ve ofertas ni el catálogo de libros (llevan precios): ni siquiera se piden.
  if (rol !== "admin") {
    return <NovedadesClient initialNovedades={await getAllNovedades()} initialOfertas={[]} initialLibros={[]} soloNovedades />;
  }
  const [novedades, ofertas, libros] = await Promise.all([getAllNovedades(), getAllOfertas(), getAllLibros()]);
  return <NovedadesClient initialNovedades={novedades} initialOfertas={ofertas} initialLibros={libros} />;
}
