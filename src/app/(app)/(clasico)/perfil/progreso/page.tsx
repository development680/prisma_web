import type { Metadata } from "next";
import Link from "next/link";
import { getProgreso } from "@/lib/perfil";
import styles from "@/styles/facil.module.css";
import { IconoFlecha, IconoVolver } from "@/components/facil/iconos";

export const metadata: Metadata = { title: "Mi progreso | PRISMA" };

export default async function ProgresoPage() {
  const p = await getProgreso();
  const nada = p.unidadesHechas === 0 && p.actividadesEmpezadas === 0;

  return (
    <div className={styles.pagina}>
      <Link href="/perfil" className={styles.volver}>
        <IconoVolver size={26} />
        Mi cuenta
      </Link>

      <header>
        <p className={styles.eyebrow}>Mi cuenta</p>
        <h1 className={styles.titulo}>
          Mi <span className={styles.enfasis}>progreso</span>
        </h1>
        <p className={styles.lead}>Esto es lo que has hecho hasta hoy.</p>
      </header>

      <section className={styles.numeros} aria-label="Resumen">
        <div className={styles.numero}>
          <b>{p.unidadesHechas}</b>
          <span>{p.unidadesHechas === 1 ? "unidad hecha" : "unidades hechas"}</span>
        </div>
        <div className={styles.numero}>
          <b>{p.formacionesTerminadas}</b>
          <span>{p.formacionesTerminadas === 1 ? "formación terminada" : "formaciones terminadas"}</span>
        </div>
        <div className={styles.numero}>
          <b>{p.actividadesEmpezadas}</b>
          <span>{p.actividadesEmpezadas === 1 ? "actividad empezada" : "actividades empezadas"}</span>
        </div>
      </section>

      {nada ? (
        <section className={styles.nota}>
          <b>Todavía no has empezado nada</b>
          <small>Cuando hagas tu primera unidad o actividad, aquí verás tu avance.</small>
          <div className={styles.acciones}>
            <Link href="/formacion" className={`${styles.btn} ${styles.btnP}`}>
              Ver las formaciones
            </Link>
            <Link href="/actividades" className={`${styles.btn} ${styles.btnS}`}>
              Ver las actividades
            </Link>
          </div>
        </section>
      ) : (
        p.temas.length > 0 && (
          <section aria-labelledby="temas">
            <h2 className={styles.subtitulo} id="temas">
              Temas donde has <span className={styles.enfasis}>practicado</span>
            </h2>
            <div className={styles.filas}>
              {p.temas.map((t) => (
                <Link key={t.slug} href={`/actividades/${t.slug}`} className={styles.fila}>
                  <span className={styles.filaTxt}>
                    <b>{t.titulo}</b>
                    <span>
                      {t.actividades} {t.actividades === 1 ? "actividad" : "actividades"} con avance
                    </span>
                  </span>
                  <IconoFlecha size={28} />
                </Link>
              ))}
            </div>
          </section>
        )
      )}
    </div>
  );
}
