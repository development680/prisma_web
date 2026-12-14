"use client";

import { useState, useTransition } from "react";
import styles from "@/styles/plataforma.module.css";
import { pedirAviso } from "@/lib/avisos-actions";
import { Ico } from "./Ico";

// "Avísame cuando esté": se guarda en la cuenta (tabla section_notify) y se puede quitar.
export function AvisoBoton({ seccion, inicial }: { seccion: string; inicial: boolean }) {
  const [activo, setActivo] = useState(inicial);
  const [error, setError] = useState(false);
  const [pendiente, empezar] = useTransition();

  const alternar = () => {
    const nuevo = !activo;
    setActivo(nuevo);
    setError(false);
    empezar(async () => {
      const ok = await pedirAviso(seccion, nuevo).catch(() => false);
      if (ok === "sin-sesion") {
        window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!ok) {
        setActivo(!nuevo);
        setError(true);
      }
    });
  };

  return (
    <>
      <button type="button" className={`${styles.btn} ${activo ? styles.btnG : styles.btnP}`} onClick={alternar} disabled={pendiente} aria-pressed={activo}>
        <Ico k="campana" size={18} />
        {activo ? "Te avisaremos" : "Avísame cuando esté"}
      </button>
      {error && <p role="alert">No pudimos guardarlo. Intenta de nuevo.</p>}
    </>
  );
}
