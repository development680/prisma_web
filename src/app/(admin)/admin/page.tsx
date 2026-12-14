import type { Metadata } from "next";
import { getDashboardData } from "@/lib/admin/dashboard-actions";
import { DashboardClient } from "./DashboardClient";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Dashboard | Panel admin Prisma" };

export default async function AdminDashboardPage() {
  await requireAdmin();
  const data = await getDashboardData();
  return <DashboardClient data={data} adminName={data.adminFirstName} />;
}
