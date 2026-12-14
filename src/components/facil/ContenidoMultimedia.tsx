import Link from "next/link";
import { notFound } from "next/navigation";
import styles from "@/styles/facil.module.css";
import type { Contenido, SeccionMultimedia } from "@/content/catalogo";
import { getContenido, getContenidos } from "@/lib/multimedia";
import { getSeccion } from "@/lib/secciones";
import { getYoutubeEmbedUrl, getYoutubeVideoId } from "@/lib/youtube";
import { IconoAfuera, IconoFlecha, IconoPlay, IconoSeccion, IconoVolver } from "./iconos";

const TEXTOS: Record<SeccionMultimedia, { etiqueta: string; titulo: string; enfasis: string; intro: string; vacioTitulo: string; vacioTexto: string; accion: string }> = {
  podcast: {
    etiqueta: "Escucha a tu ritmo",
    titulo: "El",
    enfasis: "Podcast",
    intro: "Episodios para escuchar con calma, donde quieras.",
    vacioTitulo: "El podcast llega muy pronto",
    vacioTexto: "Estamos preparando los primeros episodios. Cuando estén listos, los vas a encontrar aquí.",
    accion: "Escuchar",
  },
  empoderamiento: {
    etiqueta: "Videos para ti",
    titulo: "",
    enfasis: "Empoderamiento",
    intro: "Videos que te inspiran y te dan herramientas para el día a día.",
    vacioTitulo: "Los primeros videos llegan muy pronto",
    vacioTexto: "Estamos preparando este contenido. Cuando esté listo, lo vas a encontrar aquí.",
    accion: "Ver video",
  },
  "global-education": {
    etiqueta: "Global Education by PENSER",
    titulo: "",
    enfasis: "Global Education",
    intro: "El contenido de Global Education by PENSER.",
    vacioTitulo: "Este contenido llega muy pronto",
    vacioTexto: "Estamos preparando esta sección. Cuando esté lista, la vas a encontrar aquí.",
    accion: "Ver",
  },
};

function miniatura(c: Contenido): string | null {
  if (c.imagen) return c.imagen;
  if (c.youtube) {
    const id = getYoutubeVideoId(c.youtube);
    if (id) return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  }
  return null;
}

function esHttps(url: string | undefined): url is string {
  return !!url && url.startsWith("https://");
}

// Dirección de Spotify para incrustar un episodio (solo acepta open.spotify.com).
function spotifyEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.hostname !== "open.spotify.com") return null;
    const m = u.pathname.match(/^\/(?:embed\/)?(episode|show)\/([A-Za-z0-9]+)/);
    return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null;
  } catch {
    return null;
  }
}

export async function ListaContenido({ seccion }: { seccion: SeccionMultimedia }) {
  const t = TEXTOS[seccion];
  const meta = getSeccion(seccion);
  const items = await getContenidos(seccion);

  return (
    <div className={styles.pagina}>
      <header>
        <p className={styles.eyebrow}>{t.etiqueta}</p>
        <h1 className={styles.titulo}>
          {t.titulo} <span className={styles.enfasis}>{t.enfasis}</span>
        </h1>
        <p className={styles.lead}>{t.intro}</p>
      </header>

      {items.length === 0 ? (
        <section className={styles.pronto} aria-live="polite">
          <span className={styles.prontoIco}>
            <IconoSeccion nombre={meta.icono} size={44} />
          </span>
          <h2>{t.vacioTitulo}</h2>
          <p>{t.vacioTexto}</p>
          <Link href="/" className={`${styles.btn} ${styles.btnS}`}>
            <IconoVolver size={26} />
            Volver al inicio
          </Link>
        </section>
      ) : (
        <div className={styles.gridContenido}>
          {items.map((c) => {
            const img = miniatura(c);
            return (
              <Link key={c.id} href={`/${seccion}/${c.id}`} className={styles.contenidoCard}>
                <span className={styles.contenidoImg}>
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element -- miniatura externa (YouTube o la que se indique en el catálogo)
                    <img src={img} alt="" loading="lazy" />
                  ) : (
                    <span className={styles.contenidoSinImg}>
                      <IconoSeccion nombre={meta.icono} size={48} />
                    </span>
                  )}
                  <span className={styles.contenidoPlay} aria-hidden="true">
                    <IconoPlay size={30} />
                  </span>
                </span>
                <span className={styles.contenidoTxt}>
                  {(c.serie || c.duracion) && (
                    <span className={styles.contenidoMeta}>
                      {c.serie && <span className={styles.chip}>{c.serie}</span>}
                      {c.duracion && <span className={styles.chip}>{c.duracion}</span>}
                    </span>
                  )}
                  <span className={styles.tarjetaTit}>{c.titulo}</span>
                  <span className={styles.tarjetaTxt}>{c.descripcion}</span>
                  <span className={styles.tarjetaAccion}>
                    {t.accion}
                    <IconoFlecha size={24} />
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export async function DetalleContenido({ seccion, id }: { seccion: SeccionMultimedia; id: string }) {
  const c = await getContenido(seccion, id);
  if (!c) notFound();
  const meta = getSeccion(seccion);

  const youtube = c.youtube ? getYoutubeEmbedUrl(c.youtube) : null;
  const spotify = c.spotify ? spotifyEmbed(c.spotify) : null;
  const audio = esHttps(c.audio) ? c.audio : null;
  const enlace = esHttps(c.enlace) ? c.enlace : null;

  return (
    <div className={styles.pagina}>
      <Link href={meta.href} className={styles.volver}>
        <IconoVolver size={26} />
        {meta.titulo}
      </Link>

      <header>
        {c.serie && <p className={styles.eyebrow}>{c.serie}</p>}
        <h1 className={styles.titulo}>{c.titulo}</h1>
        {c.duracion && <p className={styles.meta}>{c.duracion}</p>}
      </header>

      {youtube && (
        <div className={styles.reproductor}>
          <iframe src={youtube} title={c.titulo} loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      )}
      {spotify && (
        <div className={styles.reproductorAudio}>
          <iframe src={spotify} title={c.titulo} loading="lazy" allow="encrypted-media" height="232" />
        </div>
      )}
      {audio && (
        <div className={styles.reproductorAudio}>
          <audio controls preload="none" src={audio} className={styles.audio}>
            Tu navegador no puede reproducir este audio.
          </audio>
        </div>
      )}
      {enlace && (
        <a href={enlace} target="_blank" rel="noreferrer" className={`${styles.btn} ${styles.btnP}`} style={{ alignSelf: "flex-start" }}>
          <IconoAfuera size={26} />
          Abrir
        </a>
      )}

      <p className={styles.lead}>{c.descripcion}</p>
    </div>
  );
}
