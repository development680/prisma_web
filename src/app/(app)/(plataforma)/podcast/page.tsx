import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { getContenidos } from "@/lib/multimedia";
import { getAvisos } from "@/lib/avisos";
import { miniatura } from "@/lib/multimedia-vista";
import { RUTAS } from "@/lib/plataforma";
import { Ico, Ph } from "@/components/plataforma/Ico";
import { Cab, MuyPronto, Pag } from "@/components/plataforma/Pagina";

export const metadata: Metadata = { title: "Podcast | PRISMA" };

export default async function Podcast() {
  const [episodios, avisos] = await Promise.all([getContenidos("podcast"), getAvisos()]);
  const color = RUTAS.podcast.color;
  const [destacado] = episodios;

  return (
    <Pag color={color}>
      <Cab ruta={RUTAS.podcast} sub="Escucha estos episodios donde quieras: en casa, caminando o descansando." />
      {!destacado ? (
        <MuyPronto titulo="El podcast llega muy pronto" texto="Estamos preparando los primeros episodios. Cuando estén listos, los vas a encontrar aquí." seccion="podcast" avisado={avisos.includes("podcast")} />
      ) : (
        <>
          <section className={styles.destac}>
            <Ph color={color} icono="mic" img={miniatura(destacado)} />
            <div>
              <span className={styles.nuevoEp}>
                <i />
                EPISODIO DESTACADO
              </span>
              <h2>{destacado.titulo}</h2>
              {destacado.descripcion && <p>{destacado.descripcion}</p>}
              {destacado.duracion && (
                <span className={styles.dur}>
                  <Ico k="reloj" />
                  {destacado.duracion}
                </span>
              )}
              <div>
                <Link className={`${styles.btn} ${styles.btnP}`} href={`/podcast/${destacado.id}`}>
                  ▶ Escuchar
                </Link>
              </div>
            </div>
          </section>

          <div className={styles.secT} style={{ ["--cc" as string]: color }}>
            <h2>Todos los episodios</h2>
          </div>
          {episodios.map((p, k) => (
            <Link key={p.id} className={styles.ep} href={`/podcast/${p.id}`} style={{ animationDelay: `${k * 0.05}s`, textDecoration: "none", color: "inherit" }}>
              <span className={styles.epN}>{k + 1}</span>
              <Ph color={color} icono="mic" img={miniatura(p)} />
              <div>
                <small>{p.serie?.toUpperCase() ?? "PODCAST PRISMA"}</small>
                <b>{p.titulo}</b>
                {p.descripcion && <p>{p.descripcion}</p>}
              </div>
              <span className={styles.epT}>{p.duracion ?? ""}</span>
              <span className={styles.epBtn}>
                <Ico k="flecha" />
              </span>
            </Link>
          ))}
        </>
      )}
    </Pag>
  );
}
