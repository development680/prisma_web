import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getJuego } from "@/lib/juegos";
import { getBestScore } from "@/lib/cognitive/game-actions";
import { getDailyChallengeState } from "@/lib/cognitive/daily-challenge-actions";
import { GemSequenceGame } from "@/components/juegos/GemSequenceGame";
import { DailyChallenge } from "@/components/juegos/DailyChallenge";
import { RetoMemoriaActividad } from "@/components/actividades/RetoMemoriaActividad";
import styles from "@/styles/facil.module.css";
import dimStyles from "@/styles/dimension-page.module.css";
import cogStyles from "@/styles/estimulacion-cognitiva.module.css";
import { IconoVolver } from "@/components/facil/iconos";

export async function generateMetadata({ params }: PageProps<"/juegos/[juego]">): Promise<Metadata> {
  const { juego } = await params;
  const j = getJuego(juego);
  return { title: j ? `${j.titulo} | PRISMA` : "Juegos | PRISMA" };
}

export default async function JuegoPage({ params }: PageProps<"/juegos/[juego]">) {
  const { juego } = await params;
  const j = getJuego(juego);
  if (!j) notFound();

  const {
    data: { user },
  } = await (await createClient()).auth.getUser();

  let contenido: React.ReactNode;
  if (j.slug === "secuencia-de-gemas") {
    contenido = (
      <section className={cogStyles.bloque}>
        <GemSequenceGame initialBestScore={await getBestScore()} />
      </section>
    );
  } else if (j.slug === "desafio-del-dia") {
    contenido = (
      <section className={cogStyles.bloque}>
        <DailyChallenge state={await getDailyChallengeState()} />
      </section>
    );
  } else {
    contenido = <RetoMemoriaActividad />;
  }

  return (
    <div className={styles.pagina}>
      <Link href="/juegos" className={styles.volver}>
        <IconoVolver size={26} />
        Todos los juegos
      </Link>

      {/* Cada juego trae su propio título y explicación; este título solo lo leen los lectores de pantalla. */}
      <h1 className="sr-only">{j.titulo}</h1>

      {!user && (
        <p className={styles.lead}>
          Estás mirando como visitante: puedes jugar, pero para guardar tu puntaje y tu avance <Link href="/registro">crea tu cuenta gratis</Link> o{" "}
          <Link href={`/login?next=${encodeURIComponent(`/juegos/${j.slug}`)}`}>entra</Link>.
        </p>
      )}

      {/* Los juegos son los mismos de PRISMA; se envuelven en el contenedor que les da sus colores. */}
      <div className={`${dimStyles.pagina} ${styles.actividadesCaja}`}>{contenido}</div>
    </div>
  );
}
