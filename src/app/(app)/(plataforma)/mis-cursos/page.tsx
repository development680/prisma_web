import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { getFormaciones } from "@/lib/formaciones";
import { COLORES_SERIE, RUTAS } from "@/lib/plataforma";
import { Cab, Pag } from "@/components/plataforma/Pagina";
import { ListaMisCursos, type CursoMio } from "@/components/plataforma/ListaMisCursos";

export const metadata: Metadata = { title: "Mis cursos | PRISMA" };

export default async function MisCursos() {
  const formaciones = await getFormaciones();

  // Mis cursos = los que ya empezaste (tienen al menos una unidad hecha).
  const mios: CursoMio[] = formaciones.flatMap((f, i) => {
    if (f.hechas === 0) return [];
    const siguiente = f.unidades.find((u) => u.estado === "siguiente");
    return [
      {
        id: f.id,
        titulo: f.title,
        tipo: f.topic,
        color: COLORES_SERIE[i % COLORES_SERIE.length],
        img: f.thumbnailUrl ?? f.welcomeImageUrl,
        pct: f.pct,
        hechas: f.hechas,
        total: f.unidades.length,
        href: siguiente ? `/formacion/${f.id}/${siguiente.id}` : `/formacion/${f.id}`,
      },
    ];
  });

  return (
    <Pag color={RUTAS["mis-cursos"].color}>
      <Cab ruta={RUTAS["mis-cursos"]} sub="Retoma tu aprendizaje donde lo dejaste." />
      {mios.length === 0 ? (
        <div className={styles.vacio}>
          <b>Aún no has empezado ningún curso</b>
          Explora la formación y empieza el primero.
          <div>
            <Link className={`${styles.btn} ${styles.btnP}`} href="/formacion">
              Ver la formación
            </Link>
          </div>
        </div>
      ) : (
        <ListaMisCursos cursos={mios} />
      )}
    </Pag>
  );
}
