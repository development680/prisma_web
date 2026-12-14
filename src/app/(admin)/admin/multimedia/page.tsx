import type { Metadata } from "next";
import { getMultimediaAdmin } from "@/lib/admin/multimedia-actions";
import { requireStaff } from "@/lib/admin/guard";
import { MultimediaClient } from "./MultimediaClient";

export const metadata: Metadata = { title: "Podcast y videos | Panel admin Prisma" };

export default async function AdminMultimediaPage() {
  await requireStaff();
  const { items, falta, error } = await getMultimediaAdmin();
  return <MultimediaClient items={items} falta={falta} error={error} />;
}
