import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { JUEGOS } from "@/lib/juegos";
import { RUTAS } from "@/lib/plataforma";
import { Ico } from "@/components/plataforma/Ico";
import { Cab, Pag } from "@/components/plataforma/Pagina";

export const metadata: Metadata = { title: "Juegos | PRISMA" };

// Color y símbolo de cada juego (solo decoración de la tarjeta).
const ADORNO: Record<string, { color: string; simbolo: string }> = {
  "secuencia-de-gemas": { color: "#b8a4e3", simbolo: "◆" },
  "reto-de-memoria": { color: "#7fb7e6", simbolo: "◎" },
  "desafio-del-dia": { color: "#aebd52", simbolo: "✦" },
};

export default function Juegos() {
  return (
    <Pag color={RUTAS.juegos.color}>
      <Cab ruta={RUTAS.juegos} sub="Juegos para entrenar la memoria, la atención y la mente, jugando." />
      <div className={styles.grid}>
        {JUEGOS.map((j, k) => {
          const a = ADORNO[j.slug] ?? { color: "#7fb7e6", simbolo: "◆" };
          return (
            <Link key={j.slug} className={styles.juego} href={`/juegos/${j.slug}`} style={{ ["--pc" as string]: a.color, animationDelay: `${k * 0.05}s` }}>
              <div className={styles.juegoVis}>
                <span className={styles.fx} aria-hidden="true">
                  {[
                    [10, 18],
                    [76, 12],
                    [16, 66],
                    [80, 62],
                  ].map(([x, y], i) => (
                    <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.7}s` }} />
                  ))}
                </span>
                <span className={styles.grande}>
                  {a.simbolo}
                  <small>{j.etiqueta.toUpperCase()}</small>
                </span>
              </div>
              <span className={styles.etq}>
                <Ico k="juego" size={14} />
                {j.etiqueta}
              </span>
              <h3>{j.titulo}</h3>
              <p style={{ margin: "0 6px 6px", fontSize: ".86rem", color: "var(--ink-muted)" }}>{j.resumen}</p>
            </Link>
          );
        })}
      </div>
    </Pag>
  );
}
