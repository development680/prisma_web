"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "@/styles/libros.module.css";

export function LectorMuestra({
  libroId,
  titulo,
  totalPaginas,
  paginas,
  tieneAcceso,
  diasPrueba,
  comprarUrl,
}: {
  libroId: string;
  titulo: string;
  totalPaginas: number | null;
  paginas: string[];
  tieneAcceso: boolean;
  diasPrueba: number;
  comprarUrl: string | null;
}) {
  const [actual, setActual] = useState(1);
  const hojas = useRef<(HTMLDivElement | null)[]>([]);

  // La página "actual" es la que más ocupa la pantalla. Se calcula en cada
  // scroll para que también acierte tras un salto.
  useEffect(() => {
    function calcular() {
      const alto = window.innerHeight;
      let mejor = 1;
      let mayor = -1;
      hojas.current.forEach((h, i) => {
        if (!h) return;
        const r = h.getBoundingClientRect();
        const visible = Math.min(r.bottom, alto) - Math.max(r.top, 0);
        if (visible > mayor) {
          mayor = visible;
          mejor = i + 1;
        }
      });
      setActual(mejor);
    }
    window.addEventListener("scroll", calcular, { passive: true });
    window.addEventListener("resize", calcular);
    return () => {
      window.removeEventListener("scroll", calcular);
      window.removeEventListener("resize", calcular);
    };
  }, []);

  return (
    <div className={styles.lector}>
      <header className={styles.barra}>
        <Link href={`/ebooks/${libroId}`} className={styles.barraBtn}>
          ← Volver
        </Link>
        <div className={styles.barraTitulo}>
          <b>{titulo}</b>
          <small>
            Muestra · página {actual} de {paginas.length}
            {diasPrueba > 0 ? ` · prueba: ${diasPrueba} ${diasPrueba === 1 ? "día" : "días"}` : ""}
          </small>
        </div>
        {tieneAcceso ? (
          <a href={`/api/libros/${libroId}/descargar`} className={`${styles.barraBtn} ${styles.soloEscritorio}`}>
            Descargar PDF
          </a>
        ) : (
          comprarUrl && (
            <a href={comprarUrl} target="_blank" rel="noreferrer" className={`${styles.barraBtn} ${styles.soloEscritorio}`}>
              Comprar
            </a>
          )
        )}
        <span className={styles.progreso} style={{ width: `${(actual / paginas.length) * 100}%` }} aria-hidden="true" />
      </header>

      <div className={styles.hojas} onContextMenu={(e) => e.preventDefault()}>
        {paginas.map((url, i) => (
          <div
            key={url}
            className={styles.hoja}
            data-n={i + 1}
            ref={(el) => {
              hojas.current[i] = el;
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada temporal de Supabase Storage */}
            <img src={url} alt={`Página ${i + 1} de ${titulo}`} loading={i < 2 ? "eager" : "lazy"} draggable={false} />
            <span className={styles.numHoja}>{i + 1}</span>
          </div>
        ))}
      </div>

      <section className={styles.fin}>
        <span className={styles.eyebrow}>Fin de la muestra</span>
        <h2>
          {tieneAcceso ? (
            <>
              ¡Esto es solo el <em>comienzo</em>!
            </>
          ) : (
            <>
              ¿Quieres seguir <em>leyendo</em>?
            </>
          )}
        </h2>
        <p>
          {tieneAcceso
            ? `Descarga el libro completo${totalPaginas ? ` (${totalPaginas} páginas)` : ""} y léelo a tu ritmo.`
            : `Esta era una muestra de ${paginas.length} páginas${totalPaginas ? ` de las ${totalPaginas} que tiene el libro` : ""}. Para descargarlo completo, cómpralo o hazte miembro en PRISMA.`}
        </p>
        <div className={styles.panel}>
          <div className={styles.acciones}>
            {tieneAcceso ? (
              <a href={`/api/libros/${libroId}/descargar`} className={`${styles.btn} ${styles.btnP}`}>
                Descargar el libro (PDF)
              </a>
            ) : (
              comprarUrl && (
                <a href={comprarUrl} target="_blank" rel="noreferrer" className={`${styles.btn} ${styles.btnP}`}>
                  Comprarlo o hacerme miembro en PRISMA
                </a>
              )
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
