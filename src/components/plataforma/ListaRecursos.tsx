"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { COLORES_SERIE } from "@/lib/plataforma";
import { nombreFormato, tamanoLegible, type RecursoPublico } from "@/lib/biblioteca-tipos";
import { Ico, Ph } from "./Ico";

// Guías y plantillas descargables, con chips para ver un solo tema. El archivo no se abre en la página: se descarga.
export function ListaRecursos({ recursos, esMiembro, tieneCuenta }: { recursos: RecursoPublico[]; esMiembro: boolean; tieneCuenta: boolean }) {
  const [tema, setTema] = useState("todos");
  const temas = [...new Set(recursos.map((r) => r.categoria))].sort((a, b) => a.localeCompare(b, "es"));
  const color = (c: string) => COLORES_SERIE[temas.indexOf(c) % COLORES_SERIE.length];
  const mostrar = tema === "todos" ? recursos : recursos.filter((r) => r.categoria === tema);

  return (
    <>
      {temas.length > 1 && (
        <div className={styles.chips} role="group" aria-label="Temas">
          {["todos", ...temas].map((t) => (
            <button key={t} type="button" className={styles.chip} aria-pressed={tema === t} style={t !== "todos" ? { ["--cc" as string]: color(t) } : undefined} onClick={() => setTema(t)}>
              {t !== "todos" && <i />}
              {t === "todos" ? "Todos" : t}
            </button>
          ))}
        </div>
      )}
      <div className={styles.recursos}>
        {mostrar.map((r) => {
          const bloqueado = r.soloMiembros && !esMiembro;
          const peso = tamanoLegible(r.bytes);
          return (
            <article key={r.id} className={styles.recurso} style={{ ["--pc" as string]: color(r.categoria) }}>
              <Ph color={color(r.categoria)} img={r.portada} icono="recurso" titulo={r.portada ? undefined : nombreFormato(r.formato)} />
              <div className={styles.recursoB}>
                <span className={styles.cardTipo}>
                  {r.categoria} · {nombreFormato(r.formato)}
                  {peso ? ` · ${peso}` : ""}
                </span>
                <h3>{r.titulo}</h3>
                {r.descripcion && <p>{r.descripcion}</p>}
                {bloqueado ? (
                  <Link className={`${styles.btn} ${styles.btnOro} ${styles.btnS}`} href={tieneCuenta ? "/membresia" : `/login?next=${encodeURIComponent("/recursos")}`}>
                    <Ico k="corona" size={18} />
                    <span>{tieneCuenta ? "Solo para miembros" : "Entra para descargar"}</span>
                  </Link>
                ) : (
                  // Es una descarga: el servidor responde con un enlace temporal, no se navega con el router.
                  <a className={`${styles.btn} ${styles.btnP} ${styles.btnS}`} href={`/api/recursos/${r.id}/descargar`}>
                    <Ico k="flecha" size={18} />
                    <span>{tieneCuenta ? "Descargar" : "Entra para descargar"}</span>
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
