"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { Ph } from "./Ico";

export type CursoMio = { id: string; titulo: string; tipo: string; color: string; img: string | null; pct: number; href: string; hechas: number; total: number };

const C = 2 * Math.PI * 26;

// Mis cursos: los que ya empezaste ("En marcha") y los que terminaste ("Completados"), con su anillo de avance.
export function ListaMisCursos({ cursos }: { cursos: CursoMio[] }) {
  const enMarcha = cursos.filter((c) => c.pct < 100);
  const hechos = cursos.filter((c) => c.pct >= 100);
  const [estado, setEstado] = useState<"marcha" | "hecho">(enMarcha.length > 0 || hechos.length === 0 ? "marcha" : "hecho");
  const lista = estado === "marcha" ? enMarcha : hechos;

  return (
    <>
      <div className={styles.toggle} style={{ width: "fit-content", marginBottom: 22 }}>
        <button type="button" aria-pressed={estado === "marcha"} onClick={() => setEstado("marcha")}>
          En marcha ({enMarcha.length})
        </button>
        <button type="button" aria-pressed={estado === "hecho"} onClick={() => setEstado("hecho")}>
          Completados ({hechos.length})
        </button>
      </div>
      <div className={styles.lista2}>
        {lista.length > 0 ? (
          lista.map((m, k) => (
            <Link key={m.id} className={styles.mc} href={m.href} style={{ ["--pc" as string]: m.color, animationDelay: `${k * 0.05}s` }}>
              <Ph color={m.color} img={m.img} icono="formacion" />
              <div>
                <span className={styles.cardTipo}>{m.tipo}</span>
                <b>{m.titulo}</b>
                <span style={{ color: "var(--accent-text)", fontWeight: 800, fontSize: ".92rem" }}>
                  {m.pct >= 100 ? "Repasar" : "Continuar"} · {m.hechas} de {m.total}
                </span>
              </div>
              <div className={styles.anillo} role="img" aria-label={`${m.pct}% hecho`}>
                <svg viewBox="0 0 64 64">
                  <circle className={styles.f} cx="32" cy="32" r="26" />
                  <circle className={styles.v} cx="32" cy="32" r="26" strokeDasharray={C} strokeDashoffset={C * (1 - m.pct / 100)} />
                </svg>
                <b>{m.pct}%</b>
              </div>
            </Link>
          ))
        ) : (
          <div className={styles.vacio}>
            <b>{estado === "marcha" ? "No tienes cursos en marcha" : "Todavía no has completado ninguno"}</b>
            <Link className={`${styles.btn} ${styles.btnP}`} href="/formacion">
              Explorar la formación
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
