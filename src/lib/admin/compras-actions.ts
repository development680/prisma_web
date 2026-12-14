"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "./guard";
import { approvePayment } from "@/lib/membership/payments";
import { notificar } from "@/lib/notificar";

export type EstadoCompra = "pending" | "approved" | "declined" | "error";

export type CompraAdmin = {
  id: string;
  tipo: "membership" | "book";
  plan: string | null;
  libro: string | null;
  persona: string;
  correo: string;
  medio: "paypal" | "wompi";
  monto: number;
  moneda: string;
  estado: EstadoCompra;
  referencia: string | null;
  creada: string;
  pagada: string | null;
};

// Pagos de membresía y de e-books sueltos. Los automáticos (Wompi y PayPal) los procesa el servidor al recibir la confirmación
// de la pasarela; aquí solo se ven y, si hace falta, se resuelve a mano uno que quedó pendiente.
export async function getComprasAdmin(): Promise<CompraAdmin[]> {
  await requireAdmin();
  const admin = createAdminClient();
  const { data } = await admin
    .from("membership_payments")
    .select("id, user_id, provider, amount_charged, currency, status, provider_ref, kind, libro_id, plan, created_at, paid_at")
    .order("created_at", { ascending: false })
    .limit(500);
  const filas = data ?? [];
  const personas = [...new Set(filas.map((f) => f.user_id as string))];
  const libros = [...new Set(filas.map((f) => f.libro_id as string | null).filter((x): x is string => !!x))];

  const [{ data: perfiles }, { data: catalogo }, correos] = await Promise.all([
    personas.length ? admin.from("profiles").select("id, full_name, last_name").in("id", personas) : Promise.resolve({ data: [] }),
    libros.length ? admin.from("libros_catalogo").select("id, title").in("id", libros) : Promise.resolve({ data: [] }),
    admin.auth.admin.listUsers({ page: 1, perPage: 500 }),
  ]);
  const nombres = new Map((perfiles ?? []).map((p) => [p.id as string, [p.full_name, p.last_name].filter(Boolean).join(" ")]));
  const titulos = new Map((catalogo ?? []).map((l) => [l.id as string, l.title as string]));
  const lista = correos.data && "users" in correos.data ? correos.data.users : [];
  const correoDe = new Map(lista.map((u) => [u.id, u.email ?? ""]));

  return filas.map((f) => ({
    id: f.id as string,
    tipo: f.kind === "book" ? "book" : "membership",
    plan: (f.plan as string | null) ?? null,
    libro: f.libro_id ? (titulos.get(f.libro_id as string) ?? "E-book") : null,
    persona: nombres.get(f.user_id as string) || "—",
    correo: correoDe.get(f.user_id as string) ?? "",
    medio: f.provider === "paypal" ? "paypal" : "wompi",
    monto: Number(f.amount_charged),
    moneda: f.currency as string,
    estado: f.status as EstadoCompra,
    referencia: (f.provider_ref as string | null) ?? null,
    creada: f.created_at as string,
    pagada: (f.paid_at as string | null) ?? null,
  }));
}

// Aprueba o rechaza a mano un pago PENDIENTE (por ejemplo una transferencia verificada fuera de la pasarela).
// Aprobar hace lo mismo que la pasarela: da acceso al e-book o suma 30 días de membresía, y es idempotente.
// Se comprueba el rol aquí: una acción de servidor se puede invocar directamente, sin pasar por la página.
export async function resolverCompra(id: string, accion: "aprobar" | "rechazar"): Promise<{ ok: boolean; error?: string }> {
  const { user } = await requireAdmin();
  const admin = createAdminClient();
  const { data: pago } = await admin.from("membership_payments").select("id, user_id, kind, status, amount_charged, currency").eq("id", id).maybeSingle();
  if (!pago) return { ok: false, error: "No encontramos ese pago" };
  if (pago.status !== "pending") return { ok: false, error: "Ese pago ya no está pendiente" };

  if (accion === "rechazar") {
    const { error } = await admin.from("membership_payments").update({ status: "declined" }).eq("id", id).eq("status", "pending");
    if (error) return { ok: false, error: "No se pudo rechazar el pago" };
  } else {
    // La referencia deja constancia de quién lo aprobó a mano.
    const r = await approvePayment(id, `manual:${user.id}:${Date.now()}`, { amount: Number(pago.amount_charged), currency: pago.currency as string });
    if (!r.ok) return { ok: false, error: r.reason };
    // Igual que en el panel de PENSER: la persona recibe un aviso en su campanita.
    await notificar(pago.user_id as string, pago.kind === "book" ? { tipo: "compra", titulo: "¡Compra aprobada!", cuerpo: "Ya puedes descargar tu e-book completo.", enlace: "/contribuciones" } : { tipo: "compra", titulo: "¡Contribución recibida!", cuerpo: "Tu membresía está activa. ¡Gracias por acompañar a PRISMA!", enlace: "/contribuciones" });
  }

  revalidatePath("/admin/compras");
  revalidatePath("/contribuciones");
  revalidatePath("/membresia");
  return { ok: true };
}
