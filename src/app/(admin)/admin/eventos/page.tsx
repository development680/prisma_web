import type { Metadata } from "next";
import { getAllCommunityEvents } from "@/lib/admin/community-events-actions";
import { EventosClient } from "./EventosClient";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Eventos | Panel admin Prisma" };

export default async function AdminEventosPage() {
  await requireAdmin();
  const events = await getAllCommunityEvents();
  return <EventosClient initialEvents={events} />;
}
