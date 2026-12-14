"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/facil.module.css";
import { elegirLibro } from "@/lib/libros/elegir-actions";

// Follower Support: elige este e-book como uno de sus 2 del mes.
export function ElegirLibroBoton({ libroId, restantes }: { libroId: string; restantes: number }) {
  const router = useRouter();
  const [pendiente, empezar] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        className={`${styles.btn} ${styles.btnP}`}
        disabled={pendiente}
        onClick={() =>
          empezar(async () => {
            setError(null);
            const r = await elegirLibro(libroId);
            if (r.ok) router.refresh();
            else setError(r.error);
          })
        }
      >
        {pendiente ? "Guardando…" : `Elegir este e-book (te ${restantes === 1 ? "queda 1" : `quedan ${restantes}`} este mes)`}
      </button>
      {error && (
        <p role="alert" className={styles.panelTexto}>
          {error}
        </p>
      )}
    </>
  );
}
