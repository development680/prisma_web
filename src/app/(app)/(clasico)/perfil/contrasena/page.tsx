import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/facil.module.css";
import { IconoVolver } from "@/components/facil/iconos";
import { ContrasenaForm } from "./ContrasenaForm";

export const metadata: Metadata = { title: "Mi contraseña | PRISMA" };

export default function ContrasenaPage() {
  return (
    <div className={styles.pagina}>
      <Link href="/perfil" className={styles.volver}>
        <IconoVolver size={26} />
        Mi cuenta
      </Link>

      <header>
        <p className={styles.eyebrow}>Mi cuenta</p>
        <h1 className={styles.titulo}>
          Mi <span className={styles.enfasis}>contraseña</span>
        </h1>
        <p className={styles.lead}>Escribe la contraseña nueva dos veces. Debe tener al menos 8 letras o números.</p>
      </header>

      <ContrasenaForm />

      <section className={styles.nota}>
        <small>Cambiar la contraseña aquí también la cambia en PRISMA, porque es la misma cuenta.</small>
      </section>
    </div>
  );
}
