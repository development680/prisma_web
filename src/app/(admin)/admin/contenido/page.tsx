import type { Metadata } from "next";
import { getAggregatedContent } from "@/lib/admin/aggregated-content";
import { ContenidoClient } from "./ContenidoClient";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Contenido | Panel admin Prisma" };

export default async function AdminContentPage() {
  await requireAdmin();
  const items = await getAggregatedContent();
  return <ContenidoClient initialItems={items} />;
}
