import type { Metadata } from "next";
import { DetalleContenido } from "@/components/facil/ContenidoMultimedia";
import { getContenido } from "@/lib/multimedia";

export async function generateMetadata({ params }: PageProps<"/global-education/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getContenido("global-education", id);
  return { title: c ? `${c.titulo} | PRISMA` : "PRISMA" };
}

export default async function Detalle({ params }: PageProps<"/global-education/[id]">) {
  const { id } = await params;
  return <DetalleContenido seccion="global-education" id={id} />;
}
