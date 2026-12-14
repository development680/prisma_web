"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { Ico, Ph, Play } from "./Ico";

export type VideoItem = { id: string; titulo: string; duracion: string | null; img: string | null };
export type GrupoVideos = { clave: string; titulo: string; color: string; items: VideoItem[] };

function Fila({ grupo, ruta }: { grupo: GrupoVideos; ruta: string }) {
  const fila = useRef<HTMLDivElement>(null);
  const mover = (dir: number) => fila.current?.scrollBy({ left: dir * fila.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <>
      <div className={styles.secT} style={{ ["--cc" as string]: grupo.color }}>
        <h2>{grupo.titulo}</h2>
        <div className={styles.der}>
          {grupo.items.length} {grupo.items.length === 1 ? "video" : "videos"}
          <button type="button" className={styles.flecha} onClick={() => mover(-1)} aria-label="Anterior">
            <Ico k="izq" />
          </button>
          <button type="button" className={styles.flecha} onClick={() => mover(1)} aria-label="Siguiente">
            <Ico k="flecha" />
          </button>
        </div>
      </div>
      <div className={`${styles.fila} ${styles.fila5}`} ref={fila}>
        {grupo.items.map((v) => (
          <Link key={v.id} className={styles.card} href={`${ruta}/${v.id}`} style={{ ["--pc" as string]: grupo.color }}>
            <Ph color={grupo.color} img={v.img} titulo={v.img ? undefined : v.titulo} />
            <Play />
            <div className={styles.cardB}>
              <h3>{v.titulo}</h3>
              {v.duracion && (
                <span className={styles.cardMeta}>
                  <Ico k="reloj" size={14} /> {v.duracion}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

// Videos agrupados por serie, con chips para ver una sola serie o todas.
export function FilasVideos({ grupos, ruta }: { grupos: GrupoVideos[]; ruta: string }) {
  const [filtro, setFiltro] = useState("todas");
  const mostrar = filtro === "todas" ? grupos : grupos.filter((g) => g.clave === filtro);

  return (
    <>
      {grupos.length > 1 && (
        <div className={styles.chips} role="group" aria-label="Series">
          {[{ clave: "todas", titulo: "Todas", color: "" }, ...grupos].map((g) => (
            <button key={g.clave} type="button" className={styles.chip} aria-pressed={filtro === g.clave} style={g.color ? { ["--cc" as string]: g.color } : undefined} onClick={() => setFiltro(g.clave)}>
              {g.color && <i />}
              {g.titulo}
            </button>
          ))}
        </div>
      )}
      {mostrar.map((g) => (
        <Fila key={g.clave} grupo={g} ruta={ruta} />
      ))}
    </>
  );
}
