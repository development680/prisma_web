"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";

export type LibroItem = { id: string; titulo: string; autor: string; formato: string; precio: number; img: string | null; color: string };

// Biblioteca de e-books como portadas, con el orden que elija la persona.
export function ListaLibros({ libros }: { libros: LibroItem[] }) {
  const [orden, setOrden] = useState("destacados");
  const lista = [...libros];
  if (orden === "az") lista.sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
  if (orden === "precio") lista.sort((a, b) => a.precio - b.precio);

  return (
    <>
      <div className={styles.barraH}>
        <span>
          <b>{libros.length}</b> {libros.length === 1 ? "e-book" : "e-books"}
        </span>
        <select className={styles.select} aria-label="Ordenar" value={orden} onChange={(e) => setOrden(e.target.value)}>
          <option value="destacados">Destacados</option>
          <option value="az">De la A a la Z</option>
          <option value="precio">Menor precio</option>
        </select>
      </div>
      <div className={styles.libros}>
        {lista.map((l, k) => (
          <Link key={l.id} className={styles.libro} href={`/ebooks/${l.id}`} style={{ ["--pc" as string]: l.color, animationDelay: `${k * 0.05}s` }}>
            {l.img ? (
              <div className={`${styles.portada} ${styles.portadaImg}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- portadas cargadas desde el panel, de dominios variados */}
                <img src={l.img} alt="" loading="lazy" />
              </div>
            ) : (
              <div className={styles.portada}>
                <span className={styles.forma} />
                <small>PRISMA</small>
                <b>{l.titulo}</b>
                <small>by PENSER</small>
              </div>
            )}
            <span className={styles.cardTipo} style={{ ["--pc" as string]: "#7fb7e6", display: "block", margin: "12px 0 2px" }}>
              E-book · {l.precio > 0 ? `US$${l.precio.toFixed(2)}` : "Gratis"}
            </span>
            <h3>{l.titulo}</h3>
            <p>{[l.autor, l.formato].filter(Boolean).join(" · ")}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
