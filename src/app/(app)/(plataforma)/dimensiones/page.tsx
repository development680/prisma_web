import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { DIMENSIONS } from "@/lib/dimensions";
import { fotoDimension } from "@/lib/fotos";
import { COLORES_DIMENSION, RUTAS } from "@/lib/plataforma";
import { ACTIVIDADES_POR_TEMA, getActividadesEmpezadas } from "@/lib/temas";
import { Ph } from "@/components/plataforma/Ico";
import { Cab, Pag } from "@/components/plataforma/Pagina";

export const metadata: Metadata = { title: "Dimensiones | PRISMA" };

export default async function Dimensiones() {
  const empezadas = await getActividadesEmpezadas();

  return (
    <Pag color={RUTAS.dimensiones.color}>
      <Cab ruta={RUTAS.dimensiones} sub="Las 10 dimensiones del bienestar PRISMA. Elige una para ver sus actividades y ejercicios." />
      <div className={styles.grid}>
        {DIMENSIONS.map((d, k) => {
          const hechas = empezadas[d.slug] ?? 0;
          const color = COLORES_DIMENSION[k];
          return (
            <Link key={d.slug} className={styles.card} href={`/actividades/${d.slug}`} style={{ ["--pc" as string]: color, animationDelay: `${k * 0.04}s` }}>
              <Ph color={color} titulo={d.title} icono="dims" img={fotoDimension(d.slug)} />
              <div className={styles.cardB}>
                <span className={styles.cardTipo}>Dimensión {String(k + 1).padStart(2, "0")}</span>
                <h3>{d.title}</h3>
                <span className={styles.cardMeta}>
                  {hechas} de {ACTIVIDADES_POR_TEMA} actividades empezadas
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </Pag>
  );
}
