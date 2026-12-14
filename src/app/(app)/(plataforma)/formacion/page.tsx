import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { getFormaciones } from "@/lib/formaciones";
import { getAvisos } from "@/lib/avisos";
import { COLORES_SERIE, RUTAS, esReciente } from "@/lib/plataforma";
import { Ph } from "@/components/plataforma/Ico";
import { Cab, MuyPronto, Pag } from "@/components/plataforma/Pagina";

export const metadata: Metadata = { title: "Formación | PRISMA" };

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export default async function Formacion() {
  const [formaciones, avisos] = await Promise.all([getFormaciones(), getAvisos()]);

  return (
    <Pag color={RUTAS.formacion.color}>
      <Cab ruta={RUTAS.formacion} sub="Cursos con videos, lecturas y más. Avanza a tu ritmo: PRISMA guarda dónde ibas." />
      {formaciones.length === 0 ? (
        <MuyPronto titulo="Los primeros cursos llegan muy pronto" texto="Estamos preparando la formación. Cuando esté lista, la vas a encontrar aquí." seccion="formacion" avisado={avisos.includes("formacion")} />
      ) : (
        <>
          <div className={styles.secT}>
            <h2>Cursos y diplomados</h2>
            <div className={styles.der}>{plural(formaciones.length, "programa", "programas")}</div>
          </div>
          <div className={styles.formGrid}>
            {formaciones.map((f, k) => {
              const color = COLORES_SERIE[k % COLORES_SERIE.length];
              const siguiente = f.unidades.find((u) => u.estado === "siguiente");
              const enCurso = f.hechas > 0 && f.hechas < f.unidades.length && siguiente;
              const foto = f.thumbnailUrl ?? f.welcomeImageUrl;
              return (
                <Link key={f.id} className={styles.card} href={enCurso ? `/formacion/${f.id}/${siguiente.id}` : `/formacion/${f.id}`} style={{ ["--pc" as string]: color, animationDelay: `${k * 0.06}s` }}>
                  {esReciente(f.creada) && <span className={`${styles.badge} ${styles.badgeN}`}>Nuevo</span>}
                  <Ph color={color} icono="formacion" img={foto} titulo={foto ? undefined : f.title} />
                  <div className={styles.cardB}>
                    <span className={styles.cardTipo}>{f.topic}</span>
                    <h3>{f.title}</h3>
                    <span className={styles.cardMeta}>
                      {[plural(f.unidades.length, "unidad", "unidades"), f.totalMinutos > 0 ? `${f.totalMinutos} min` : "", f.hechas > 0 ? `${f.pct}% hecho` : ""].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </Pag>
  );
}
