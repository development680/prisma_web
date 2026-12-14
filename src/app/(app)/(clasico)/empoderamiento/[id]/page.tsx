import type { Metadata } from "next";
import { DetalleContenido } from "@/components/facil/ContenidoMultimedia";
import { getContenido } from "@/lib/multimedia";

export async function generateMetadata({ params }: PageProps<"/empoderamiento/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getContenido("empoderamiento", id);
  return { title: c ? `${c.titulo} | PRISMA` : "PRISMA" };
}

export default async function Detalle({ params }: PageProps<"/empoderamiento/[id]">) {
  const { id } = await params;
  return <DetalleContenido seccion="empoderamiento" id={id} />;
}
