import type { Metadata } from "next";
import { getAllIntergenerationalProjects, getIntergenerationalPairs } from "@/lib/admin/intergenerational-admin-actions";
import { EncuentrosClient } from "./EncuentrosClient";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Intergeneracional | Panel admin Prisma" };

export default async function AdminEncuentrosPage() {
  await requireAdmin();
  const [projects, pairs] = await Promise.all([getAllIntergenerationalProjects(), getIntergenerationalPairs()]);
  return <EncuentrosClient initialProjects={projects} initialPairs={pairs} />;
}
