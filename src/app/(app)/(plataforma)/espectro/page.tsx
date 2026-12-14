import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { DIMENSIONS } from "@/lib/dimensions";
import { COLORES_DIMENSION, RUTAS } from "@/lib/plataforma";
import { ACTIVIDADES_POR_TEMA, getActividadesEmpezadas } from "@/lib/temas";
import { Cab, Pag } from "@/components/plataforma/Pagina";

export const metadata: Metadata = { title: "Mi espectro | PRISMA" };

const CX = 200;
const CY = 200;

// Un gajo de la rueda entre dos radios.
function arco(k: number, n: number, r0: number, r1: number) {
  const a0 = (k / n) * 2 * Math.PI - Math.PI / 2 + 0.02;
  const a1 = ((k + 1) / n) * 2 * Math.PI - Math.PI / 2 - 0.02;
  const p = (a: number, r: number) => `${CX + r * Math.cos(a)} ${CY + r * Math.sin(a)}`;
  return `M${p(a0, r0)} L${p(a0, r1)} A${r1} ${r1} 0 0 1 ${p(a1, r1)} L${p(a1, r0)} A${r0} ${r0} 0 0 0 ${p(a0, r0)}Z`;
}

export default async function Espectro() {
  // Cifras reales: de las actividades de cada dimensión, cuántas ya empezaste.
  const empezadas = await getActividadesEmpezadas();
  const n = DIMENSIONS.length;
  const pcts = DIMENSIONS.map((d) => Math.round(((empezadas[d.slug] ?? 0) / ACTIVIDADES_POR_TEMA) * 100));
  const prom = Math.round(pcts.reduce((a, b) => a + b, 0) / n);

  return (
    <Pag color={RUTAS.espectro.color}>
      <Cab ruta={RUTAS.espectro} sub="Tu bienestar en las 10 dimensiones, visualizado. Crece con cada actividad que empiezas." />
      <div className={styles.espectro}>
        <div className={styles.rueda}>
          <svg viewBox="0 0 400 400" role="img" aria-label={`Avance promedio ${prom}%`}>
            {DIMENSIONS.map((d, k) => (
              <g key={d.slug}>
                <path d={arco(k, n, 90, 180)} fill={COLORES_DIMENSION[k]} opacity=".14" />
                {pcts[k] > 0 && (
                  <path className={styles.seg} d={arco(k, n, 90, 90 + (90 * pcts[k]) / 100)} fill={COLORES_DIMENSION[k]}>
                    <title>{`${d.title}: ${pcts[k]}%`}</title>
                  </path>
                )}
              </g>
            ))}
            <circle cx="200" cy="200" r="80" fill="var(--surface-1)" stroke="var(--hair-2)" />
            <text className={styles.centro} x="200" y="205" textAnchor="middle">
              {prom}%
            </text>
            <text className={styles.sub} x="200" y="230" textAnchor="middle">
              TU ESPECTRO
            </text>
          </svg>
        </div>
        <div className={styles.barrasE}>
          {DIMENSIONS.map((d, k) => (
            <Link key={d.slug} className={styles.be} href={`/actividades/${d.slug}`} style={{ ["--pc" as string]: COLORES_DIMENSION[k] }}>
              <span>{d.title}</span>
              <i>
                <b style={{ width: `${pcts[k]}%` }} />
              </i>
              <em>{pcts[k]}%</em>
            </Link>
          ))}
        </div>
      </div>
    </Pag>
  );
}
