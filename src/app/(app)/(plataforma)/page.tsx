import Image from "next/image";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { createClient } from "@/lib/supabase/server";
import { DIMENSIONS } from "@/lib/dimensions";
import { getFormaciones } from "@/lib/formaciones";
import { getLibrosCatalogo } from "@/lib/libros/catalogo";
import { getRecientes } from "@/lib/multimedia";
import { miniatura, esVideo } from "@/lib/multimedia-vista";
import { COLORES_DIMENSION, RUTAS, esReciente } from "@/lib/plataforma";
import { Ico, Ph, Play, type NombreIco } from "@/components/plataforma/Ico";
import { Pag } from "@/components/plataforma/Pagina";
import { SaludoHora } from "@/components/plataforma/SaludoHora";

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const dos = (n: number) => String(n).padStart(2, "0");

type Nuevo = { clave: string; fecha: string; tipo: string; titulo: string; meta: string; color: string; href: string; img: string | null; icono?: NombreIco; video?: boolean };

const TIPO_MULTIMEDIA = {
  podcast: { tipo: "Podcast", ruta: "/podcast", color: RUTAS.podcast.color, icono: "mic" as const },
  empoderamiento: { tipo: "Empoderamiento", ruta: "/empoderamiento", color: RUTAS.empoderamiento.color, icono: "video" as const },
  "global-education": { tipo: "Global Education", ruta: "/global-education", color: RUTAS.global.color, icono: "mundo" as const },
};

export default async function Inicio() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: datos } = user ? await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle() : { data: null };
  const nombre = datos?.full_name?.trim().split(/\s+/)[0] ?? "";

  const [formaciones, libros, recientes] = await Promise.all([getFormaciones(), getLibrosCatalogo(), getRecientes(8)]);

  // Lo más nuevo: lo último que se publicó (formaciones, e-books, podcast y videos), con su fecha real.
  const todos: Nuevo[] = [
    ...formaciones.map((f) => ({
      clave: `f-${f.id}`,
      fecha: f.creada,
      tipo: "Formación",
      titulo: f.title,
      meta: [plural(f.unidades.length, "unidad", "unidades"), f.totalMinutos > 0 ? `${f.totalMinutos} min` : ""].filter(Boolean).join(" · "),
      color: RUTAS.formacion.color,
      href: `/formacion/${f.id}`,
      img: f.thumbnailUrl ?? f.welcomeImageUrl,
      icono: "formacion" as const,
    })),
    ...libros.map((l) => ({
      clave: `l-${l.id}`,
      fecha: l.createdAt,
      tipo: "E-book",
      titulo: l.title,
      meta: l.author,
      color: RUTAS.ebooks.color,
      href: `/ebooks/${l.id}`,
      img: l.imageUrl,
      icono: "libro" as const,
    })),
    ...recientes.map((r) => {
      const t = TIPO_MULTIMEDIA[r.seccion];
      return {
        clave: `m-${r.contenido.id}`,
        fecha: r.fecha,
        tipo: t.tipo,
        titulo: r.contenido.titulo,
        meta: r.contenido.duracion ?? r.contenido.serie ?? "",
        color: t.color,
        href: `${t.ruta}/${r.contenido.id}`,
        img: miniatura(r.contenido),
        icono: t.icono,
        video: esVideo(r.contenido),
      };
    }),
  ];
  const nuevos = todos.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()).slice(0, 4);

  return (
    <Pag color="#aebd52">
      <section className={styles.hero}>
        <div>
          <span className={styles.saludo}>
            <i />
            <SaludoHora />
            {nombre ? `, ${nombre}` : ""}
          </span>
          <h1>
            Bienvenido a tu
            <br />
            <em>espacio PRISMA</em>
          </h1>
          <p>Bienestar, aprendizaje y comunidad para personas de 60 años o más: cursos, juegos, lecturas y encuentros para vivir con propósito, a tu ritmo.</p>
          <div className={styles.heroAcc}>
            <Link className={`${styles.btn} ${styles.btnP}`} href="/dimensiones">
              Explorar dimensiones
            </Link>
            <Link className={`${styles.btn} ${styles.btnG}`} href="/empoderamiento">
              Ver videos
            </Link>
          </div>
        </div>
        <div className={styles.orbita} aria-hidden="true">
          <span className={styles.aro}>
            <i />
          </span>
          <span className={styles.aro}>
            <i />
          </span>
          <span className={styles.aro} />
          <div className={styles.prisma3d}>
            <Image src="/prisma-icono.png" alt="" width={150} height={150} priority />
          </div>
          <span className={styles.flotante} style={{ left: "4%", top: "28%", ["--fc" as string]: "#e8c95a" }}>
            <Ico k="bombilla" />
            Aprendizaje
          </span>
          <span className={styles.flotante} style={{ right: "2%", top: "16%", ["--fc" as string]: "#e39bb6", animationDelay: "1.5s" }}>
            <Ico k="corazon" />
            Bienestar
          </span>
          <span className={styles.flotante} style={{ right: "10%", bottom: "12%", ["--fc" as string]: "#9fd3c9", animationDelay: "3s" }}>
            <Ico k="comunidad" />
            Comunidad
          </span>
        </div>
      </section>

      {nuevos.length > 0 && (
        <>
          <div className={styles.secT}>
            <h2>Lo más nuevo</h2>
          </div>
          <div className={styles.grid4}>
            {nuevos.map((n, k) => (
              <Link key={n.clave} className={styles.card} href={n.href} style={{ ["--pc" as string]: n.color, animationDelay: `${k * 0.07}s` }}>
                {esReciente(n.fecha) && <span className={`${styles.badge} ${styles.badgeN}`}>Nuevo</span>}
                <Ph color={n.color} img={n.img} titulo={n.img ? undefined : n.titulo} icono={n.icono} />
                {n.video && <Play />}
                <div className={styles.cardB}>
                  <span className={styles.cardTipo}>{n.tipo}</span>
                  <h3>{n.titulo}</h3>
                  {n.meta && <span className={styles.cardMeta}>{n.meta}</span>}
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      <div className={styles.secT}>
        <h2>Las 10 dimensiones</h2>
        <div className={styles.der}>
          <Link className={`${styles.btn} ${styles.btnG} ${styles.btnS}`} href="/dimensiones">
            Ver todas
          </Link>
        </div>
      </div>
      <div className={styles.dimsMini}>
        {DIMENSIONS.map((d, k) => (
          <Link key={d.slug} className={styles.dm} href={`/actividades/${d.slug}`} style={{ ["--pc" as string]: COLORES_DIMENSION[k] }}>
            <small>{dos(k + 1)}</small>
            <b>{d.title}</b>
          </Link>
        ))}
      </div>
    </Pag>
  );
}
