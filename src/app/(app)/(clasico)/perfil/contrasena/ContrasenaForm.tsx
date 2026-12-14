"use client";

import { useActionState, useState } from "react";
import { cambiarClave, type ClaveState } from "@/lib/perfil-actions";
import styles from "@/styles/facil.module.css";
import { IconoCheck } from "@/components/facil/iconos";

const inicial: ClaveState = { error: null, listo: false };

export function ContrasenaForm() {
  const [estado, accion, guardando] = useActionState(cambiarClave, inicial);
  const [ver, setVer] = useState(false);

  return (
    <form action={accion} className={styles.formularioPerfil}>
      <div className={styles.campo}>
        <label htmlFor="clave">Contraseña nueva</label>
        <div className={styles.claveFila}>
          <input className={styles.input} id="clave" name="clave" type={ver ? "text" : "password"} autoComplete="new-password" />
          <button type="button" className={styles.mostrar} onClick={() => setVer((v) => !v)} aria-pressed={ver} aria-controls="clave">
            {ver ? "Ocultar" : "Ver"}
          </button>
        </div>
      </div>
      <div className={styles.campo}>
        <label htmlFor="repetida">Escríbela otra vez</label>
        <input className={styles.input} id="repetida" name="repetida" type={ver ? "text" : "password"} autoComplete="new-password" />
      </div>

      {estado.error && (
        <p className={styles.errorMsg} role="alert">
          {estado.error}
        </p>
      )}
      {estado.listo && (
        <p className={styles.okMsg} role="status">
          <IconoCheck size={26} />
          ¡Listo! Tu contraseña nueva ya está guardada.
        </p>
      )}

      <button type="submit" disabled={guardando} className={`${styles.btn} ${styles.btnP}`}>
        {guardando ? "Guardando…" : "Guardar contraseña"}
      </button>
    </form>
  );
}
