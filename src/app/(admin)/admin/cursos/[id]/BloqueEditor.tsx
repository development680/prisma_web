"use client";

import { useRef, useState } from "react";
import styles from "@/styles/editor-curso.module.css";
import { esArchivoDelCurso, esDriveODocs, esYoutube, nombreBloque, sinEtiquetas, type BloqueDoc } from "@/lib/cursos/bloques";
import { getYoutubeVideoId } from "@/lib/youtube";
import { REGLAS_SUBIDA, tamanoLegible, type DestinoArchivo } from "@/lib/cursos/subidas";
import { EditorTexto } from "./EditorTexto";
import { QuizEditor } from "./QuizEditor";
import { COLOR_BLOQUE, Ico } from "./iconos";

export type Subido = { url: string; nombre: string; tamano: number };
export type SubirArchivo = (file: File, destino: DestinoArchivo) => Promise<Subido | null>;
export type ActividadLista = { id: string; title: string };

type Props = {
  b: BloqueDoc;
  n: number;
  total: number;
  onChange: (b: BloqueDoc) => void;
  onMover: (delta: -1 | 1) => void;
  onDuplicar: () => void;
  onQuitar: () => void;
  subir: SubirArchivo;
  actividades: ActividadLista[] | null;
  avisar: (m: string) => void;
};

const aceptar = (destino: DestinoArchivo) => Object.keys(REGLAS_SUBIDA[destino].tipos).join(",");
const sinExtension = (nombre: string) => nombre.replace(/\.[a-z0-9]+$/i, "");

// Zona para soltar o elegir un archivo (cuando todavía no hay uno).
function Soltar({ destino, icono, titulo, ayuda, subir, onListo }: { destino: DestinoArchivo; icono: string; titulo: string; ayuda: string; subir: SubirArchivo; onListo: (r: Subido) => void }) {
  const [subiendo, setSubiendo] = useState(false);
  const [sobre, setSobre] = useState(false);
  async function procesar(f: File | undefined) {
    if (!f) return;
    setSubiendo(true);
    const r = await subir(f, destino);
    setSubiendo(false);
    if (r) onListo(r);
  }
  return (
    <label
      className={`${styles.soltar} ${sobre ? styles.soltarSobre : ""}`}
      onDragOver={(e) => (e.preventDefault(), setSobre(true))}
      onDragLeave={() => setSobre(false)}
      onDrop={(e) => {
        e.preventDefault();
        setSobre(false);
        void procesar(e.dataTransfer.files[0]);
      }}
    >
      <Ico k={icono} />
      <b>{subiendo ? "Subiendo…" : titulo}</b>
      <span>{ayuda}</span>
      <input
        type="file"
        accept={aceptar(destino)}
        hidden
        onChange={(e) => {
          void procesar(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
}

// Botón «Cambiar» para reemplazar un archivo ya subido.
function Cambiar({ destino, subir, onListo, texto = "Cambiar" }: { destino: DestinoArchivo; subir: SubirArchivo; onListo: (r: Subido) => void; texto?: string }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  return (
    <>
      <input
        ref={entrada}
        type="file"
        accept={aceptar(destino)}
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setSubiendo(true);
          const r = await subir(f, destino);
          setSubiendo(false);
          if (r) onListo(r);
        }}
      />
      <button type="button" className={`${styles.btn} ${styles.btnSm}`} disabled={subiendo} onClick={() => entrada.current?.click()}>
        <Ico k="subirArchivo" size={16} />
        {subiendo ? "Subiendo…" : texto}
      </button>
    </>
  );
}

function FilaArchivo({ tipo, nombre, tamano, destino, subir, onListo, onQuitar }: { tipo: "pdf" | "audio" | "archivo"; nombre: string; tamano: number; destino: DestinoArchivo; subir: SubirArchivo; onListo: (r: Subido) => void; onQuitar: () => void }) {
  return (
    <div className={styles.archivo} style={{ ["--c" as string]: COLOR_BLOQUE[tipo] }}>
      <span className={styles.archivoIco}>
        <Ico k={tipo} />
      </span>
      <span className={styles.archivoTxt}>
        <b>{nombre || "Archivo cargado"}</b>
        {tamano > 0 && <small>{tamanoLegible(tamano)}</small>}
      </span>
      <Cambiar destino={destino} subir={subir} onListo={onListo} />
      <button type="button" className={`${styles.iconBtn} ${styles.iconBtnPeligro}`} aria-label="Quitar archivo" onClick={onQuitar}>
        <Ico k="x" />
      </button>
    </div>
  );
}

function Campo({ id, etiqueta, opcional, ayuda, children }: { id: string; etiqueta: string; opcional?: boolean; ayuda?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className={styles.campo}>
      <label htmlFor={id}>
        {etiqueta} {opcional && <span className={styles.opc_}>(opcional)</span>}
      </label>
      {children}
      {ayuda && <span className={styles.ayuda}>{ayuda}</span>}
    </div>
  );
}

function Interruptor({ activo, onChange, titulo, ayuda }: { activo: boolean; onChange: (v: boolean) => void; titulo: string; ayuda: string }) {
  return (
    <div className={styles.opcionSw} onClick={() => onChange(!activo)}>
      <button type="button" role="switch" aria-checked={activo} aria-label={titulo} className={styles.switch} onClick={(e) => (e.stopPropagation(), onChange(!activo))} />
      <span>
        <b>{titulo}</b>
        <small>{ayuda}</small>
      </span>
    </div>
  );
}

// Una línea que resume el bloque (se ve en la cabecera, sobre todo cuando está plegado).
function resumen(b: BloqueDoc, actividades: ActividadLista[] | null): string {
  switch (b.tipo) {
    case "texto":
      return sinEtiquetas(b.html).slice(0, 90) || "Sin texto todavía";
    case "imagen":
      return b.url ? b.alt || "Imagen cargada" : "Sin imagen";
    case "video":
      return b.url.trim() || "Sin enlace";
    case "audio":
      return b.titulo || (b.url ? "Audio cargado" : "Sin audio");
    case "pdf":
      return b.titulo || b.nombre || (b.url ? "Presentación cargada" : "Sin archivo");
    case "archivo":
      return b.nombre || "Sin archivo";
    case "boton":
      return b.texto || "Botón sin texto";
    case "quiz":
      return `${b.preguntas.length} ${b.preguntas.length === 1 ? "pregunta" : "preguntas"} · aprueba con ${b.minimo}%`;
    case "actividad":
      return actividades?.find((a) => a.id === b.actividadId)?.title ?? "Sin actividad elegida";
  }
}

function Cuerpo({ b, onChange, subir, actividades, avisar }: Pick<Props, "b" | "onChange" | "subir" | "actividades" | "avisar">) {
  switch (b.tipo) {
    case "texto":
      return <EditorTexto valor={b.html} onChange={(html) => onChange({ ...b, html })} />;

    case "imagen":
      return (
        <>
          {b.url ? (
            <>
              <div className={styles.vistaImg}>
                {/* eslint-disable-next-line @next/next/no-img-element -- imagen pública de Supabase Storage */}
                <img src={b.url} alt={b.alt || "Imagen del paso"} />
              </div>
              <div>
                <Cambiar destino="imagen" texto="Cambiar imagen" subir={subir} onListo={(r) => onChange({ ...b, url: r.url })} />
              </div>
            </>
          ) : (
            <Soltar destino="imagen" icono="imagen" titulo="Sube una imagen" ayuda="JPG, PNG o WebP · hasta 5 MB" subir={subir} onListo={(r) => onChange({ ...b, url: r.url })} />
          )}
          <div className={styles.rejilla2}>
            <Campo id={`alt-${b.id}`} etiqueta="Texto alternativo" ayuda="Describe la imagen para quien no puede verla.">
              <input id={`alt-${b.id}`} className={styles.input} value={b.alt} maxLength={300} placeholder="Ej.: Persona mayor usando una tableta" onChange={(e) => onChange({ ...b, alt: e.target.value })} />
            </Campo>
            <Campo id={`pie-${b.id}`} etiqueta="Pie de imagen" opcional>
              <input id={`pie-${b.id}`} className={styles.input} value={b.pie} maxLength={300} placeholder="Texto debajo de la imagen" onChange={(e) => onChange({ ...b, pie: e.target.value })} />
            </Campo>
          </div>
        </>
      );

    case "video": {
      const id = getYoutubeVideoId(b.url);
      return (
        <>
          <Campo
            id={`vid-${b.id}`}
            etiqueta="Enlace del video"
            ayuda={b.url.trim() && !esYoutube(b.url) ? <span className={styles.mal}>Pega un enlace de YouTube (youtube.com o youtu.be).</span> : "Pega el enlace tal como aparece en YouTube."}
          >
            <input id={`vid-${b.id}`} className={styles.input} type="url" value={b.url} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => onChange({ ...b, url: e.target.value })} />
          </Campo>
          <Campo id={`vt-${b.id}`} etiqueta="Título" opcional>
            <input id={`vt-${b.id}`} className={styles.input} value={b.titulo} maxLength={300} placeholder="Ej.: Clase 1 · Introducción" onChange={(e) => onChange({ ...b, titulo: e.target.value })} />
          </Campo>
          <div className={styles.yt}>
            {id ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}`} title="Vista previa del video" loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen /> : <div className={styles.ytVacio}>La vista previa aparecerá aquí</div>}
          </div>
        </>
      );
    }

    case "audio":
      return (
        <>
          <Campo id={`at-${b.id}`} etiqueta="Título del audio" opcional>
            <input id={`at-${b.id}`} className={styles.input} value={b.titulo} maxLength={300} placeholder="Ej.: Episodio 1 – Bienvenida" onChange={(e) => onChange({ ...b, titulo: e.target.value })} />
          </Campo>
          {b.url ? (
            <>
              <FilaArchivo tipo="audio" nombre={b.titulo || "Audio cargado"} tamano={0} destino="audio" subir={subir} onListo={(r) => onChange({ ...b, url: r.url, titulo: b.titulo || sinExtension(r.nombre) })} onQuitar={() => onChange({ ...b, url: "" })} />
              <audio controls src={b.url} style={{ width: "100%" }} />
            </>
          ) : (
            <Soltar destino="audio" icono="subirArchivo" titulo="Sube un archivo" ayuda="MP3, M4A, WAV, OGG o AAC · hasta 50 MB" subir={subir} onListo={(r) => onChange({ ...b, url: r.url, titulo: b.titulo || sinExtension(r.nombre) })} />
          )}
        </>
      );

    case "pdf": {
      const propio = esArchivoDelCurso(b.url);
      const alSubir = (r: Subido) => onChange({ ...b, url: r.url, nombre: r.nombre, tamano: r.tamano, titulo: b.titulo || sinExtension(r.nombre) });
      return (
        <>
          <Campo id={`pt-${b.id}`} etiqueta="Título" opcional>
            <input id={`pt-${b.id}`} className={styles.input} value={b.titulo} maxLength={300} placeholder="Ej.: Unidad 1 – Presentación" onChange={(e) => onChange({ ...b, titulo: e.target.value })} />
          </Campo>
          {propio ? (
            <FilaArchivo tipo="pdf" nombre={b.nombre || "PDF cargado"} tamano={b.tamano} destino="pdf" subir={subir} onListo={alSubir} onQuitar={() => onChange({ ...b, url: "", nombre: "", tamano: 0 })} />
          ) : (
            <>
              <Soltar destino="pdf" icono="subirArchivo" titulo="Sube un archivo" ayuda="PDF · hasta 50 MB" subir={subir} onListo={alSubir} />
              <div className={styles.oSep}>O</div>
              <Campo
                id={`pd-${b.id}`}
                etiqueta="Enlace de Google Drive o Docs"
                ayuda={b.url.trim() && !esDriveODocs(b.url) ? <span className={styles.mal}>Debe ser un enlace de drive.google.com o docs.google.com.</span> : "El archivo debe estar compartido como «Cualquiera con el enlace»."}
              >
                <input id={`pd-${b.id}`} className={styles.input} type="url" value={b.url} placeholder="https://drive.google.com/…" onChange={(e) => onChange({ ...b, url: e.target.value, nombre: "", tamano: 0 })} />
              </Campo>
            </>
          )}
          <Interruptor activo={b.descargar} onChange={(v) => onChange({ ...b, descargar: v })} titulo="Permitir descargar el PDF" ayuda="Si está apagado, solo se puede ver dentro del paso." />
          {propio && (
            <div className={styles.vistaPdf}>
              <iframe src={b.descargar ? b.url : `${b.url}#toolbar=0&navpanes=0`} title="Vista previa del PDF" loading="lazy" />
            </div>
          )}
        </>
      );
    }

    case "archivo":
      return (
        <>
          <Campo id={`an-${b.id}`} etiqueta="Nombre que verán las personas">
            <input id={`an-${b.id}`} className={styles.input} value={b.nombre} maxLength={300} placeholder="Ej.: Guía de ejercicios para imprimir" onChange={(e) => onChange({ ...b, nombre: e.target.value })} />
          </Campo>
          {b.url ? (
            <FilaArchivo tipo="archivo" nombre={b.nombre || "Archivo cargado"} tamano={b.tamano} destino="archivo" subir={subir} onListo={(r) => onChange({ ...b, url: r.url, nombre: b.nombre || r.nombre, tamano: r.tamano })} onQuitar={() => onChange({ ...b, url: "", tamano: 0 })} />
          ) : (
            <Soltar destino="archivo" icono="subirArchivo" titulo="Sube un archivo" ayuda="PDF, Word, Excel, PowerPoint, texto, CSV o ZIP · hasta 50 MB" subir={subir} onListo={(r) => onChange({ ...b, url: r.url, nombre: b.nombre || r.nombre, tamano: r.tamano })} />
          )}
          <Campo id={`ad-${b.id}`} etiqueta="Descripción" opcional>
            <input id={`ad-${b.id}`} className={styles.input} value={b.descripcion} maxLength={600} placeholder="Qué contiene este archivo" onChange={(e) => onChange({ ...b, descripcion: e.target.value })} />
          </Campo>
        </>
      );

    case "boton":
      return (
        <>
          <div className={styles.rejilla2}>
            <Campo id={`bt-${b.id}`} etiqueta="Texto del botón">
              <input id={`bt-${b.id}`} className={styles.input} value={b.texto} maxLength={100} placeholder="Ej.: Ir al taller en vivo" onChange={(e) => onChange({ ...b, texto: e.target.value })} />
            </Campo>
            <Campo id={`bu-${b.id}`} etiqueta="Dirección (URL)" ayuda={b.url.trim() && !/^https:\/\//i.test(b.url.trim()) ? <span className={styles.mal}>Debe empezar con https://</span> : undefined}>
              <input id={`bu-${b.id}`} className={styles.input} type="url" value={b.url} placeholder="https://…" onChange={(e) => onChange({ ...b, url: e.target.value })} />
            </Campo>
          </div>
          <Interruptor activo={b.nueva} onChange={(v) => onChange({ ...b, nueva: v })} titulo="Abrir en una pestaña nueva" ayuda="Recomendado para páginas fuera de PRISMA." />
        </>
      );

    case "quiz":
      return <QuizEditor b={b} onChange={onChange} avisar={avisar} />;

    case "actividad":
      return (
        <>
          <Campo id={`ac-${b.id}`} etiqueta="Actividad">
            {actividades === null ? (
              <span className={styles.ayuda}>Buscando las actividades del curso…</span>
            ) : actividades.length === 0 ? (
              <span className={styles.mal}>Este curso todavía no tiene actividades. Créalas primero en el botón «Actividades» de arriba.</span>
            ) : (
              <select id={`ac-${b.id}`} className={styles.select} value={b.actividadId ?? ""} onChange={(e) => onChange({ ...b, actividadId: e.target.value || null })}>
                <option value="">Elige una actividad…</option>
                {actividades.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          <Campo id={`at2-${b.id}`} etiqueta="Texto que acompaña" opcional ayuda="La persona verá una tarjeta que la lleva a entregar la actividad. La rúbrica y la nota se configuran en «Actividades».">
            <input id={`at2-${b.id}`} className={styles.input} value={b.texto} maxLength={600} placeholder="Ej.: Entrega tu plan de clase para recibir tu nota" onChange={(e) => onChange({ ...b, texto: e.target.value })} />
          </Campo>
        </>
      );
  }
}

// Un bloque del paso: cabecera con su resumen y acciones (subir, bajar, duplicar, quitar, plegar) y su editor.
export function BloqueEditor({ b, n, total, onChange, onMover, onDuplicar, onQuitar, subir, actividades, avisar }: Props) {
  const [plegado, setPlegado] = useState(false);
  return (
    <article className={`${styles.tarjeta} ${styles.bloque} ${plegado ? styles.bloqueCerrado : ""}`} style={{ ["--c" as string]: COLOR_BLOQUE[b.tipo] }} aria-label={`Bloque ${n}: ${nombreBloque(b.tipo)}`}>
      <div className={styles.bloqueCab} onClick={(e) => !(e.target as HTMLElement).closest("button") && setPlegado(!plegado)}>
        <span className={styles.bloqueIco}>
          <Ico k={b.tipo} />
        </span>
        <span className={styles.bloqueTit}>
          <b>{nombreBloque(b.tipo)}</b>
          <small>Bloque {n}</small>
          <span className={styles.bloqueRes}>{resumen(b, actividades)}</span>
        </span>
        <span className={styles.bloqueAcc}>
          <button type="button" className={styles.iconBtn} title="Subir" aria-label="Subir bloque" disabled={n === 1} onClick={() => onMover(-1)}>
            <Ico k="subir" />
          </button>
          <button type="button" className={styles.iconBtn} title="Bajar" aria-label="Bajar bloque" disabled={n === total} onClick={() => onMover(1)}>
            <Ico k="bajar" />
          </button>
          <button type="button" className={styles.iconBtn} title="Duplicar" aria-label="Duplicar bloque" onClick={onDuplicar}>
            <Ico k="copiar" />
          </button>
          <button type="button" className={`${styles.iconBtn} ${styles.iconBtnPeligro}`} title="Eliminar" aria-label="Eliminar bloque" onClick={onQuitar}>
            <Ico k="borrar" />
          </button>
          <button type="button" className={`${styles.iconBtn} ${styles.bloqueFlecha}`} title={plegado ? "Abrir bloque" : "Plegar bloque"} aria-label={plegado ? "Abrir bloque" : "Plegar bloque"} aria-expanded={!plegado} onClick={() => setPlegado(!plegado)}>
            <Ico k="chevron" />
          </button>
        </span>
      </div>
      {/* Plegado solo oculta: así no se pierde el texto que se estaba escribiendo. */}
      <div className={styles.bloqueCuerpo}>
        <Cuerpo b={b} onChange={onChange} subir={subir} actividades={actividades} avisar={avisar} />
      </div>
    </article>
  );
}
