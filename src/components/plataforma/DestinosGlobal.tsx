"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { Ico, Ph, Play } from "./Ico";

export type Destino = { id: string; titulo: string; serie: string; descripcion: string; color: string; img: string | null; video: boolean };

// Contenidos de Global Education como tarjetas grandes, con chips para filtrar por serie.
export function DestinosGlobal({ destinos }: { destinos: Destino[] }) {
  const series = [...new Set(destinos.map((d) => d.serie))];
  const [filtro, setFiltro] = useState("Todos");
  const lista = destinos.filter((d) => filtro === "Todos" || d.serie === filtro);

  return (
    <>
      {series.length > 1 && (
        <div className={styles.chips} role="group" aria-label="Series">
          {["Todos", ...series].map((s) => (
            <button key={s} type="button" className={styles.chip} aria-pressed={filtro === s} onClick={() => setFiltro(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <div className={styles.grid4}>
        {lista.map((d, k) => (
          <Link key={d.id} className={styles.dest} href={`/global-education/${d.id}`} style={{ animationDelay: `${k * 0.05}s` }}>
            <Ph color={d.color} img={d.img} icono="mundo" />
            {d.video && <Play />}
            <div className={styles.destT}>
              <small>
                <Ico k="pin" />
                {d.serie}
              </small>
              <b>{d.titulo}</b>
              {d.descripcion && <span>{d.descripcion}</span>}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
