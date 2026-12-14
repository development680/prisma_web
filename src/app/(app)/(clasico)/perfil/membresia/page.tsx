import type { Metadata } from "next";
import Link from "next/link";
import { getPerfil } from "@/lib/perfil";
import { prismaUrl } from "@/lib/prisma-url";
import styles from "@/styles/facil.module.css";
import { IconoAfuera, IconoCheck, IconoVolver } from "@/components/facil/iconos";

export const metadata: Metadata = { title: "Mi membresía | PRISMA" };

function fecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
}

export default async function MembresiaPage() {
  const { membresia } = await getPerfil();
  const gestionar = prismaUrl("/perfil?tab=membresia");

  return (
    <div className={styles.pagina}>
      <Link href="/perfil" className={styles.volver}>
        <IconoVolver size={26} />
        Mi cuenta
      </Link>

      <header>
        <p className={styles.eyebrow}>Mi cuenta</p>
        <h1 className={styles.titulo}>
          Mi <span className={styles.enfasis}>membresía</span>
        </h1>
      </header>

      <section className={`${styles.estadoCaja} ${membresia.tipo === "miembro" ? styles.estadoOk : ""}`} aria-live="polite">
        {membresia.tipo === "miembro" ? (
          <>
            <span className={styles.chip}>
              <IconoCheck size={20} /> Membresía activa
            </span>
            <h2>Eres miembro</h2>
            <p>{membresia.vence ? `Tu acompañamiento está vigente hasta el ${fecha(membresia.vence)}.` : "Tu acompañamiento está vigente."}</p>
            <p>
              {membresia.plan === "esencial"
                ? "Con Follower Support eliges 2 e-books completos cada mes. Mira tus beneficios en «Mis beneficios»."
                : "Puedes descargar todos los libros de la biblioteca. Mira tus beneficios en «Mis beneficios»."}
            </p>
          </>
        ) : membresia.tipo === "prueba" ? (
          <>
            <span className={styles.chip}>Prueba gratis</span>
            <h2>
              Te {membresia.dias === 1 ? "queda 1 día" : `quedan ${membresia.dias} días`} de prueba
            </h2>
            <p>Durante la prueba puedes leer una muestra de cada libro y usar todas las formaciones y actividades.</p>
            <p>Para descargar los libros completos, hazte miembro o compra el libro que quieras.</p>
          </>
        ) : (
          <>
            <span className={styles.chip}>Sin membresía</span>
            <h2>{membresia.pruebaTermino ? "Tu prueba gratis terminó" : "Todavía no eres miembro"}</h2>
            <p>Las formaciones y actividades siguen disponibles. Para leer y descargar los libros completos, hazte miembro o compra el libro que quieras.</p>
          </>
        )}
      </section>

      <section className={styles.nota}>
        <b>¿Quieres hacerte miembro o cambiar tu modalidad de acompañamiento?</b>
        <small>Eso se hace en PRISMA, con tu misma cuenta. Se abre en otra pestaña y luego puedes volver aquí.</small>
        {gestionar && (
          <a href={gestionar} target="_blank" rel="noreferrer" className={`${styles.btn} ${styles.btnP}`}>
            <IconoAfuera size={26} />
            Ir a PRISMA
          </a>
        )}
      </section>
    </div>
  );
}
