"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/plataforma.module.css";
import { pedirBeneficio } from "@/lib/beneficios-actions";

// Formulario corto para pedir un beneficio. Se abre con un botón para no llenar la pantalla.
export function SolicitudBeneficio({ tipo, campoNombre, campoDetalle }: { tipo: string; campoNombre: string; campoDetalle: string }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [pendiente, empezar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  if (enviado) return <p className={styles.benOk}>¡Listo! Recibimos tu solicitud. Te responderemos por aquí y a tu correo.</p>;

  if (!abierto) {
    return (
      <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnS}`} onClick={() => setAbierto(true)}>
        Pedir este beneficio
      </button>
    );
  }

  return (
    <form
      className={styles.benForm}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        empezar(async () => {
          setError(null);
          const r = await pedirBeneficio({ tipo, nombre: String(f.get("nombre") ?? ""), detalle: String(f.get("detalle") ?? ""), contacto: String(f.get("contacto") ?? "") });
          if (r.ok) {
            setEnviado(true);
            router.refresh();
          } else setError(r.error);
        });
      }}
    >
      <label>
        {campoNombre}
        <input name="nombre" required maxLength={160} autoComplete="off" />
      </label>
      <label>
        {campoDetalle}
        <textarea name="detalle" required maxLength={2000} rows={4} />
      </label>
      <label>
        Teléfono o correo para contactarte (opcional)
        <input name="contacto" maxLength={160} autoComplete="off" />
      </label>
      {error && (
        <p role="alert" className={styles.benError}>
          {error}
        </p>
      )}
      <div className={styles.benAcc}>
        <button type="submit" className={`${styles.btn} ${styles.btnP} ${styles.btnS}`} disabled={pendiente}>
          {pendiente ? "Enviando…" : "Enviar solicitud"}
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnS}`} onClick={() => setAbierto(false)} disabled={pendiente}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
