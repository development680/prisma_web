import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/facil.module.css";
import { IconoVolver } from "@/components/facil/iconos";
import { AparienciaPanel } from "./AparienciaPanel";

export const metadata: Metadata = { title: "Letra y colores | PRISMA" };

export default function AparienciaPage() {
  return (
    <div className={styles.pagina}>
      <Link href="/perfil" className={styles.volver}>
        <IconoVolver size={26} />
        Mi cuenta
      </Link>

      <header>
        <p className={styles.eyebrow}>Mi cuenta</p>
        <h1 className={styles.titulo}>
          Letra y <span className={styles.enfasis}>colores</span>
        </h1>
        <p className={styles.lead}>Toca la opción que te quede más cómoda. El cambio se ve al instante.</p>
      </header>

      <AparienciaPanel />
    </div>
  );
}
