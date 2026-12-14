import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { createClient } from "@/lib/supabase/server";
import { getLibrosCatalogo } from "@/lib/libros/catalogo";
import { esPlan } from "@/lib/membresia";
import { MODALIDADES } from "@/lib/filantropia";
import { RUTAS } from "@/lib/plataforma";
import { Cab, Pag } from "@/components/plataforma/Pagina";

export const metadata: Metadata = { title: "Mis contribuciones | PRISMA" };

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

const ESTADO: Record<string, string> = { approved: "Recibida", pending: "En proceso", declined: "No se completó", error: "No se completó" };

// Historial de lo que la persona ha aportado: la contribución mensual y los libros comprados. Solo muestra lo que ya está
// registrado en la cuenta; los comprobantes y los cambios se gestionan en PRISMA.
export default async function Contribuciones() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [{ data: pagos }, libros] = await Promise.all([
    user
      ? supabase.from("membership_payments").select("id, kind, plan, libro_id, amount_charged, currency, status, provider, created_at, paid_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100)
      : Promise.resolve({ data: [] }),
    getLibrosCatalogo(),
  ]);
  const lista = pagos ?? [];

  return (
    <Pag color={RUTAS.contribuciones.color}>
      <Cab ruta={RUTAS.contribuciones} sub="Tu acompañamiento a las causas educativas de PENSER y los e-books que has comprado." />
      {lista.length === 0 ? (
        <div className={styles.nota}>
          <b>Todavía no tienes contribuciones registradas</b>
          Cuando contribuyas con una modalidad de acompañamiento o compres un e-book, aparecerá aquí.
          <div style={{ marginTop: 12 }}>
            <Link className={`${styles.btn} ${styles.btnOro}`} href="/membresia">
              Hazte miembro
            </Link>
          </div>
        </div>
      ) : (
        <div className={styles.benSolicitudes}>
          {lista.map((p) => {
            const concepto =
              p.kind === "book"
                ? `E-book: ${libros.find((l) => l.id === p.libro_id)?.title ?? "libro"}`
                : `Contribución mensual · ${esPlan(p.plan) ? MODALIDADES[p.plan].nombre : "Acompañamiento PRISMA"}`;
            const monto = `${p.currency === "COP" ? "COP " : "US$"}${Number(p.amount_charged).toLocaleString("es-CO", { maximumFractionDigits: 2 })}`;
            return (
              <div key={p.id} className={styles.benSol}>
                <div>
                  <b>{concepto}</b>
                  <span>
                    {fecha(p.paid_at ?? p.created_at)} · {p.provider === "paypal" ? "PayPal" : "Wompi"}
                  </span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <b>{monto}</b>
                  <span className={`${styles.benEstado} ${p.status === "approved" ? styles.benEstado_aprobada : ""}`}>{ESTADO[p.status] ?? p.status}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Pag>
  );
}
