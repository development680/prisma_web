import Link from "next/link";
import type { ReactNode } from "react";
import styles from "@/styles/legal.module.css";

export function PaginaLegal({ titulo, actualizado, children }: { titulo: string; actualizado: string; children: ReactNode }) {
  return (
    <main className={styles.pagina}>
      <article className={styles.hoja}>
        <Link href="/login" className={styles.volver}>← Volver a PRISMA</Link>
        <h1>{titulo}</h1>
        <p className={styles.fecha}>Última actualización: {actualizado}</p>
        {children}
        <footer className={styles.pie}>
          <Link href="/privacidad">Privacidad</Link> · <Link href="/terminos">Términos</Link>
        </footer>
      </article>
    </main>
  );
}
