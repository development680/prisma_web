import type { Metadata } from "next";
import { getAllUsersWithProfiles } from "@/lib/admin/users-actions";
import { UsuariosClient } from "./UsuariosClient";
import { requireAdmin } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Usuarios | Panel admin Prisma" };

export default async function AdminUsersPage() {
  await requireAdmin();
  const users = await getAllUsersWithProfiles();
  return <UsuariosClient initialUsers={users} />;
}
