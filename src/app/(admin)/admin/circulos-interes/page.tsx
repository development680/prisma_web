import type { Metadata } from "next";
import { getAllInterestCircles } from "@/lib/admin/interest-circles-actions";
import { InteresClient } from "./InteresClient";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Círculos de interés | Panel admin Prisma" };

export default async function AdminInteresPage() {
  await requireAdmin();
  const circles = await getAllInterestCircles();
  return <InteresClient initialCircles={circles} />;
}
