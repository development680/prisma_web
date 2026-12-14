import type { ReactNode } from "react";
import styles from "@/styles/plataforma.module.css";
import type { Ruta } from "@/lib/plataforma";
import { Ico } from "./Ico";
import { AvisoBoton } from "./AvisoBoton";

// Contenedor de cada página: toma el color de su sección (--c) para el ícono, los chips y los resaltes.
export function Pag({ color, children }: { color: string; children: ReactNode }) {
  return (
    <div className={styles.pag} style={{ ["--c" as string]: color }}>
      {children}
    </div>
  );
}

// Encabezado de página: ícono de color, título y una línea de explicación.
export function Cab({ ruta, sub, extra }: { ruta: Ruta; sub: string; extra?: ReactNode }) {
  return (
    <header className={styles.pcab}>
      <span className={styles.pcabIco}>
        <Ico k={ruta.icono} />
      </span>
      <div>
        <h1>{ruta.titulo}</h1>
        <p>{sub}</p>
      </div>
      {extra}
    </header>
  );
}

// Lo que se ve cuando una sección todavía no tiene contenido: "Muy pronto" y, si se quiere, el "Avísame".
export function MuyPronto({ titulo, texto, seccion, avisado }: { titulo: string; texto: string; seccion?: string; avisado?: boolean }) {
  return (
    <div className={styles.vacio}>
      <div className={styles.avisoCaja}>
        <b>{titulo}</b>
        <p>{texto}</p>
        {seccion && <AvisoBoton seccion={seccion} inicial={!!avisado} />}
      </div>
    </div>
  );
}
