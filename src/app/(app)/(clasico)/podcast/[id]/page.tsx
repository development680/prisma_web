import type { Metadata } from "next";
import { DetalleContenido } from "@/components/facil/ContenidoMultimedia";
import { getContenido } from "@/lib/multimedia";

export async function generateMetadata({ params }: PageProps<"/podcast/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getContenido("podcast", id);
  return { title: c ? `${c.titulo} | PRISMA` : "PRISMA" };
}

export default async function Detalle({ params }: PageProps<"/podcast/[id]">) {
  const { id } = await params;
  return <DetalleContenido seccion="podcast" id={id} />;
}
