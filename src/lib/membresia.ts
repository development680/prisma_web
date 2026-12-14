// Copia de las reglas de PRISMA (web/src/lib/membership/pricing.ts): si allá cambian los planes o precios, hay que cambiarlos también aquí.
// Planes de membresía y reglas de precio, en un archivo aparte (sin "use server")
// porque ese tipo de archivo solo puede exportar funciones async — esto son
// constantes y funciones puras normales.
//
// Cambia el cupo de e-books (esencial elige 2 al mes, ver lib/beneficios.ts; plus y premium, toda la biblioteca), el
// el precio base y cuántos referidos activos pueden bajarlo.
export type PlanId = "esencial" | "plus" | "premium";

export type Plan = {
  id: PlanId;
  nombre: string;
  precio: number; // US$ al mes, sin descuentos
  maxReferidos: number; // cuántos referidos activos bajan el precio
  descuentoPorReferido: number; // US$ que baja por cada uno
};

export const PLANES: Record<PlanId, Plan> = {
  esencial: { id: "esencial", nombre: "Esencial", precio: 15, maxReferidos: 0, descuentoPorReferido: 0 },
  plus: { id: "plus", nombre: "Plus", precio: 20, maxReferidos: 2, descuentoPorReferido: 5 },
  premium: { id: "premium", nombre: "Premium", precio: 30, maxReferidos: 6, descuentoPorReferido: 5 },
};

export const LISTA_PLANES: Plan[] = [PLANES.esencial, PLANES.plus, PLANES.premium];
export const PLAN_POR_DEFECTO: PlanId = "esencial";

// Precio más bajo que se puede llegar a pagar con ese plan (con todos sus referidos activos).
export function precioMinimo(plan: Plan): number {
  return plan.precio - plan.maxReferidos * plan.descuentoPorReferido;
}

// El precio más bajo para "desde US$…" en textos de venta.
export const PRECIO_DESDE = PLANES.esencial.precio;

export function esPlan(valor: unknown): valor is PlanId {
  return valor === "esencial" || valor === "plus" || valor === "premium";
}

export function calcularPrecioPlan(plan: PlanId, referidosActivos: number): number {
  const p = PLANES[plan];
  const n = Math.max(0, Math.min(referidosActivos, p.maxReferidos));
  return p.precio - n * p.descuentoPorReferido;
}
