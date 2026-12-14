import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getDimension } from "@/lib/dimensions";
import styles from "@/styles/facil.module.css";
import dimStyles from "@/styles/dimension-page.module.css";
import { ActividadesDeLaDimension } from "@/components/actividades/ActividadesDeLaDimension";
import { IconoVolver } from "@/components/facil/iconos";

export async function generateMetadata({ params }: PageProps<"/actividades/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = getDimension(slug);
  return { title: d ? `${d.title} | PRISMA` : "Actividades | PRISMA" };
}

export default async function ActividadesDeTemaFacil({ params }: PageProps<"/actividades/[slug]">) {
  const { slug } = await params;
  const dimension = getDimension(slug);
  if (!dimension) notFound();

  const {
    data: { user },
  } = await (await createClient()).auth.getUser();

  return (
    <div className={styles.pagina}>
      <Link href="/actividades" className={styles.volver}>
        <IconoVolver size={26} />
        Todos los temas
      </Link>

      <header>
        <p className={styles.eyebrow}>{dimension.short}</p>
        <h1 className={styles.titulo}>{dimension.title}</h1>
        <p className={styles.lead}>{dimension.description}</p>
        {!user && (
          <p className={styles.lead}>
            Estás mirando como visitante: puedes probar las actividades, pero para guardar tu avance{" "}
            <Link href={`/registro`}>crea tu cuenta gratis</Link> o <Link href={`/login?next=${encodeURIComponent(`/actividades/${dimension.slug}`)}`}>entra</Link>.
          </p>
        )}
      </header>

      {/* Las actividades son las mismas de la versión completa (mismo progreso);
          se envuelven en el contenedor que les da sus colores y variables. */}
      <div className={`${dimStyles.pagina} ${styles.actividadesCaja}`}>
        <ActividadesDeLaDimension slug={dimension.slug} />
      </div>
    </div>
  );
}
