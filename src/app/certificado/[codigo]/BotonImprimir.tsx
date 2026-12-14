"use client";

import styles from "./certificado.module.css";

export function BotonImprimir() {
  return (
    <button type="button" className={styles.boton} onClick={() => window.print()}>
      Imprimir o guardar como PDF
    </button>
  );
}
