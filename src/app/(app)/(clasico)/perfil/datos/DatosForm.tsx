"use client";

import { useActionState } from "react";
import { guardarDatos, type PerfilState } from "@/lib/perfil-actions";
import styles from "@/styles/facil.module.css";
import { IconoCheck } from "@/components/facil/iconos";

const inicial: PerfilState = { error: null, guardado: false };

export function DatosForm({ nombre, apellido, celular, ciudad }: { nombre: string; apellido: string; celular: string; ciudad: string }) {
  const [estado, accion, guardando] = useActionState(guardarDatos, inicial);

  return (
    <form action={accion} className={styles.formularioPerfil}>
      <div className={styles.campo}>
        <label htmlFor="nombre">Tu nombre</label>
        <input className={styles.input} id="nombre" name="nombre" defaultValue={nombre} autoComplete="given-name" required />
      </div>
      <div className={styles.campo}>
        <label htmlFor="apellido">Tu apellido</label>
        <input className={styles.input} id="apellido" name="apellido" defaultValue={apellido} autoComplete="family-name" />
      </div>
      <div className={styles.campo}>
        <label htmlFor="celular">Tu celular</label>
        <input className={styles.input} id="celular" name="celular" type="tel" defaultValue={celular} autoComplete="tel" />
      </div>
      <div className={styles.campo}>
        <label htmlFor="ciudad">Tu ciudad</label>
        <input className={styles.input} id="ciudad" name="ciudad" defaultValue={ciudad} autoComplete="address-level2" />
      </div>

      {estado.error && (
        <p className={styles.errorMsg} role="alert">
          {estado.error}
        </p>
      )}
      {estado.guardado && (
        <p className={styles.okMsg} role="status">
          <IconoCheck size={26} />
          ¡Listo! Guardamos tus datos.
        </p>
      )}

      <button type="submit" disabled={guardando} className={`${styles.btn} ${styles.btnP}`}>
        {guardando ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
