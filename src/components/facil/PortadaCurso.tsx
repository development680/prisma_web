"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "@/styles/curso-portada.module.css";

// ---------------------------------------------------------------------------
// Portada de un curso (lo que se ve antes de entrar al contenido): imagen grande con el botón
// principal, «Ahora te toca» y la ruta de unidades que se despliegan para ver sus pasos.
// Es el mismo archivo en PRISMA y en PRISMA fácil.
// ---------------------------------------------------------------------------

export type PasoPortada = { id: string; clave: string; titulo: string; bloqueado: boolean };
export type UnidadPortada = {
  id: string;
  titulo: string;
  descripcion: string;
  estado: "hecha" | "siguiente" | "pendiente";
  pasos: PasoPortada[];
};
type Props = {
  titulo: string;
  categoria: string;
  descripcion: string;
  color: string;
  imagen: string | null;
  minutos: number;
  pct: number;
  hechas: number;
  baseHref: string; // /cursos/<id> o /formacion/<id>
  volverHref: string;
  volverTexto: string;
  borrador: boolean;
  unidades: UnidadPortada[];
};

const ICO: Record<string, string> = {
  bienvenida: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
  introduccion: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  rac: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  material: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 14h8M8 17h5"/>',
  podcast: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  lecturas: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  cuestionario: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>',
  explicacion: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  audio: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  documento: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 14h8M8 17h5"/>',
  articulo: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  recurso: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  actividad: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11l2 2 4-4M9 17h6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  capas: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  diana: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  abajo: '<path d="M6 9l6 6 6-6"/>',
  atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
};
function Ico({ k, size = 24 }: { k: string; size?: number }) {
  return <svg className={styles.poIco} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICO[k] ?? "" }} />;
}

// Qué se encuentra en el curso, según los pasos que de verdad tiene.
const ETIQUETA_TIPO: Record<string, string> = { video: "Videos", audio: "Audios y podcast", documento: "Presentaciones", articulo: "Lecturas", recurso: "Archivos para descargar", cuestionario: "Cuestionarios", actividad: "Actividades calificadas" };

const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`);
const ph = (c: string, k = 0) => `radial-gradient(120% 90% at ${70 + k * 10}% 15%, ${c}99, transparent 60%), linear-gradient(140deg, #4a4b3c, #1a1b14)`;
const limpiar = (t: string) => t.replace(/^Unidad \d+\s*[-–:]\s*/i, "");

export function PortadaCurso(p: Props) {
  const toca = p.unidades.find((u) => u.estado === "siguiente") ?? null;
  const terminado = p.unidades.length > 0 && !toca;
  const indiceToca = toca ? p.unidades.indexOf(toca) : 0;
  const [abiertas, setAbiertas] = useState<Set<string>>(() => new Set(toca ? [toca.id] : []));
  const totalPasos = p.unidades.reduce((n, u) => n + u.pasos.length, 0);
  const accion = terminado ? "Repasar" : p.hechas > 0 ? "Continuar" : "Empezar";
  const destino = p.unidades[terminado ? 0 : indiceToca];
  const hrefPaso = (u: UnidadPortada, j: number) => `${p.baseHref}/${u.id}?paso=${j + 1}`;
  const C = 2 * Math.PI * 46;

  // lo que incluye cada unidad: los tipos de paso que de verdad tiene el curso
  const incluye: PasoPortada[] = [];
  for (const u of p.unidades) for (const x of u.pasos) if (!incluye.some((y) => y.clave === x.clave)) incluye.push(x);

  function alternar(id: string) {
    setAbiertas((antes) => {
      const nuevo = new Set(antes);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  return (
    <div className={styles.po} style={{ ["--c" as string]: p.color }}>
      <Link className={styles.poVolver} href={p.volverHref}>
        <Ico k="atras" size={22} />
        {p.volverTexto}
      </Link>
      {p.borrador && <p className={styles.poAviso}>Vista previa: este curso está en borrador y las personas todavía no lo ven.</p>}

      <section className={styles.poPortada}>
        <div className={styles.poImg} style={{ backgroundImage: ph(p.color) }}>
          {p.imagen ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagen pública de Supabase Storage
            <img src={p.imagen} alt="" />
          ) : (
            <span className={styles.poFaceta} />
          )}
        </div>
        <div className={styles.poAnillo} role="img" aria-label={`${p.pct}% completado`}>
          <svg viewBox="0 0 110 110" aria-hidden="true">
            <circle className={styles.poAnilloF} cx="55" cy="55" r="46" />
            <circle className={styles.poAnilloV} cx="55" cy="55" r="46" strokeDasharray={C} style={{ ["--c0" as string]: C, strokeDashoffset: C * (1 - p.pct / 100) }} />
          </svg>
          <b>
            {p.pct}%<small>{p.hechas > 0 ? "AVANCE" : "NUEVO"}</small>
          </b>
        </div>
        <div className={styles.poCont}>
          <span className={styles.poTag}>
            <i />
            {p.categoria}
          </span>
          <h1>{p.titulo}</h1>
          <p>{p.descripcion}</p>
          <div className={styles.poDatos}>
            <span>
              <Ico k="capas" size={18} />
              {p.unidades.length} {p.unidades.length === 1 ? "unidad" : "unidades"}
            </span>
            <span>
              <Ico k="diana" size={18} />
              {totalPasos} {totalPasos === 1 ? "paso" : "pasos"}
            </span>
            {p.minutos > 0 && (
              <span>
                <Ico k="reloj" size={18} />
                {dur(p.minutos)} aprox.
              </span>
            )}
          </div>
          <div className={styles.poAcc}>
            {destino && (
              <Link className={`${styles.poBtn} ${styles.poBtnP}`} href={hrefPaso(destino, 0)}>
                <Ico k="play" size={20} />
                {accion}
                {p.hechas > 0 && !terminado ? ` · Unidad ${indiceToca + 1}` : ""}
              </Link>
            )}
            <a className={`${styles.poBtn} ${styles.poBtnV}`} href="#unidades">
              Ver unidades
            </a>
          </div>
        </div>
      </section>

      {destino && (
        <div className={styles.poFila}>
          <article className={styles.poToca}>
            <span className={styles.poEyebrow}>{terminado ? "¡Curso completado!" : `Ahora te toca · Unidad ${indiceToca + 1}`}</span>
            <h2>{limpiar(destino.titulo)}</h2>
            {destino.descripcion && <p>{destino.descripcion}</p>}
            <div className={styles.poMini} aria-label="Pasos de la unidad">
              {destino.pasos.map((x, k) => (
                <span key={x.id} className={`${styles.poMp} ${destino.estado === "hecha" ? styles.poHecho : k === 0 && !terminado ? styles.poSig : ""}`} data-t={x.titulo} style={{ animationDelay: `${0.3 + k * 0.06}s` }}>
                  <Ico k={destino.estado === "hecha" ? "check" : x.clave} size={19} />
                </span>
              ))}
            </div>
            <Link className={`${styles.poBtn} ${styles.poBtnP}`} href={hrefPaso(destino, 0)}>
              <Ico k="play" size={20} />
              {terminado ? "Repasar la unidad" : "Empezar la unidad"}
            </Link>
          </article>
          {incluye.length > 0 && (
            <aside className={styles.poIncluye}>
              <h3>Este curso incluye</h3>
              <ul>
                {incluye.map((x) => (
                  <li key={x.clave}>
                    <span>
                      <Ico k={x.clave} size={18} />
                    </span>
                    {ETIQUETA_TIPO[x.clave] ?? x.titulo}
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      )}

      <h2 className={styles.poSecT} id="unidades">
        Todas las <span className={styles.poEnfasis}>unidades</span>
      </h2>
      <ol className={styles.poUnidades}>
        {p.unidades.map((u, k) => {
          const hecha = u.estado === "hecha";
          const esToca = u.estado === "siguiente";
          const abierta = abiertas.has(u.id);
          return (
            <li key={u.id} className={`${styles.poUnidad} ${hecha ? styles.poUHecha : ""} ${esToca ? styles.poUToca : ""} ${abierta ? styles.poAbierta : ""}`} style={{ animationDelay: `${k * 0.1}s` }}>
              <span className={styles.poNum}>{hecha ? "✓" : k + 1}</span>
              <div className={styles.poCaja}>
                <button type="button" className={styles.poCab} aria-expanded={abierta} aria-controls={`det-${u.id}`} onClick={() => alternar(u.id)}>
                  <span className={styles.poUMini} style={{ backgroundImage: ph(p.color, k) }}>
                    <span className={styles.poFaceta} />
                  </span>
                  <span>
                    <b>{limpiar(u.titulo)}</b>
                    <span className={styles.poEstado}>{hecha ? "Completada" : esToca ? (p.hechas > 0 ? "En curso" : "Te toca") : "Pendiente"}</span>
                  </span>
                  <span className={styles.poFlecha}>
                    <Ico k="abajo" size={22} />
                  </span>
                </button>
                <div className={styles.poDet} id={`det-${u.id}`}>
                  <div>
                    {u.descripcion && <p>{u.descripcion}</p>}
                    {u.pasos.length === 0 ? (
                      <p>Esta unidad todavía no tiene contenido. Vuelve pronto.</p>
                    ) : (
                      <ol className={styles.poPasos}>
                        {u.pasos.map((x, j) => (
                          <li key={x.id} className={`${hecha ? styles.poHecho : ""} ${x.bloqueado ? styles.poBloq : ""}`}>
                            <Link href={hrefPaso(u, j)} tabIndex={abierta && !x.bloqueado ? 0 : -1} title={x.bloqueado ? "Aprueba el cuestionario para ver este paso" : undefined}>
                              <span>
                                <Ico k={hecha ? "check" : x.bloqueado ? "candado" : x.clave} size={18} />
                              </span>
                              {j + 1}. {x.titulo}
                            </Link>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
