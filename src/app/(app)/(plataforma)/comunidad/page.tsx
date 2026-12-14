import type { Metadata } from "next";
import styles from "@/styles/plataforma.module.css";
import { createClient } from "@/lib/supabase/server";
import { prismaUrl } from "@/lib/prisma-url";
import { COLORES_DIMENSION, RUTAS } from "@/lib/plataforma";
import { Ico, Ph } from "@/components/plataforma/Ico";
import { Cab, MuyPronto, Pag } from "@/components/plataforma/Pagina";

export const metadata: Metadata = { title: "Comunidad y eventos | PRISMA" };

type Entrada = { clave: string; titulo: string; cuando: string; etiqueta: string; color: string; vivo: boolean; destino: string };

const FECHA = new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default async function Comunidad() {
  const supabase = await createClient();
  const [apoyo, interes, eventos] = await Promise.all([
    supabase.from("support_circles").select("id, name, schedule_text, is_live").order("position", { ascending: true }),
    supabase.from("interest_circles").select("id, name, topic, schedule_text").order("position", { ascending: true }),
    supabase.from("community_events").select("id, title, event_at, mode, location").gte("event_at", new Date().toISOString()).order("event_at", { ascending: true }).limit(12),
  ]);

  // Unirse a un círculo o a un evento se hace en PRISMA (ahí se guarda tu lugar); aquí se ve la agenda real.
  const destinoApoyo = prismaUrl("/dimensiones/salud-mental");
  const destinoSocial = prismaUrl("/dimensiones/conexion-social");

  const colorSalud = COLORES_DIMENSION[1];
  const colorSocial = COLORES_DIMENSION[2];
  const entradas: Entrada[] = [
    ...(apoyo.data ?? []).map((c) => ({ clave: `a-${c.id}`, titulo: c.name as string, cuando: c.schedule_text as string, etiqueta: "Círculo de apoyo", color: colorSalud, vivo: !!c.is_live, destino: destinoApoyo ?? "" })),
    ...(interes.data ?? []).map((c) => ({ clave: `i-${c.id}`, titulo: c.name as string, cuando: c.schedule_text as string, etiqueta: c.topic as string, color: colorSocial, vivo: false, destino: destinoSocial ?? "" })),
    ...(eventos.data ?? []).map((e) => ({
      clave: `e-${e.id}`,
      titulo: e.title as string,
      cuando: FECHA.format(new Date(e.event_at as string)),
      etiqueta: `Evento ${e.mode === "virtual" ? "virtual" : "presencial"}`,
      color: COLORES_DIMENSION[3],
      vivo: false,
      destino: destinoSocial ?? "",
    })),
  ];

  const nApoyo = apoyo.data?.length ?? 0;
  const nInteres = interes.data?.length ?? 0;
  const nEventos = eventos.data?.length ?? 0;
  const color = RUTAS.comunidad.color;

  return (
    <Pag color={color}>
      <Cab ruta={RUTAS.comunidad} sub="Círculos de apoyo, encuentros y eventos: un lugar para conversar y sentirte acompañado." />
      {entradas.length === 0 ? (
        <MuyPronto titulo="La agenda llega muy pronto" texto="Estamos organizando los primeros círculos y encuentros. Cuando estén listos, los vas a ver aquí." />
      ) : (
        <>
          <section className={styles.serie}>
            <div className={styles.abanico} aria-hidden="true">
              <Ph color="#ffb48a" />
              <Ph color="#9fd3c9" />
              <Ph color={color} icono="comunidad" />
            </div>
            <div>
              <small className={styles.ey}>COMUNIDAD</small>
              <h2>Círculos de apoyo</h2>
              <p>Grupos pequeños y guiados para conversar, acompañarse y sentirse escuchado, con una persona que modera con cariño.</p>
              <div className={styles.pills}>
                {nApoyo > 0 && (
                  <span>
                    <Ico k="capas" />
                    {nApoyo} {nApoyo === 1 ? "círculo de apoyo" : "círculos de apoyo"}
                  </span>
                )}
                {nInteres > 0 && (
                  <span>
                    <Ico k="comunidad" />
                    {nInteres} {nInteres === 1 ? "círculo de interés" : "círculos de interés"}
                  </span>
                )}
                {nEventos > 0 && (
                  <span>
                    <Ico k="reloj" />
                    {nEventos} {nEventos === 1 ? "próximo evento" : "próximos eventos"}
                  </span>
                )}
              </div>
              {destinoApoyo && (
                <div className={styles.heroAcc}>
                  <a className={`${styles.btn} ${styles.btnP}`} style={{ background: color, boxShadow: "0 0 34px rgba(255,138,116,.35)" }} href={destinoApoyo} target="_blank" rel="noreferrer">
                    <Ico k="flecha" />
                    Unirme a un círculo
                  </a>
                </div>
              )}
            </div>
          </section>

          <div className={styles.secT}>
            <h2>Agenda</h2>
          </div>
          <div className={styles.lista2}>
            {entradas.map((c, k) => {
              const contenido = (
                <>
                  <Ph color={c.color} icono="comunidad" />
                  <div>
                    <small>
                      {c.cuando.toUpperCase()}
                      {c.vivo && <em>● EN VIVO</em>}
                    </small>
                    <b>{c.titulo}</b>
                    <span className={styles.tag}>{c.etiqueta}</span>
                  </div>
                  <span className={styles.ir}>
                    <Ico k="flecha" />
                  </span>
                </>
              );
              const estilo = { ["--pc" as string]: c.color, animationDelay: `${k * 0.05}s` };
              return c.destino ? (
                <a key={c.clave} className={styles.item} href={c.destino} target="_blank" rel="noreferrer" style={estilo}>
                  {contenido}
                </a>
              ) : (
                <div key={c.clave} className={`${styles.item} ${styles.sinEnlace}`} style={estilo}>
                  {contenido}
                </div>
              );
            })}
          </div>
          {!destinoApoyo && <p className={styles.nota}>Para apuntarte a un círculo o a un evento, entra a PRISMA con tu misma cuenta.</p>}
        </>
      )}
    </Pag>
  );
}
