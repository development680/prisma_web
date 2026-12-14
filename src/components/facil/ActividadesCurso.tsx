"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "@/styles/actividades-curso.module.css";
import { createClient } from "@/lib/supabase/client";
import { entregarActividad, prepararSubidaEntrega } from "@/lib/actividades-actions";
import { MAX_ENTREGA_MB } from "@/lib/actividades-tipos";
import type { ActividadVista, DatosActividades } from "@/lib/actividades";

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long" });

function Tarjeta({ a, conSesion }: { a: ActividadVista; conSesion: boolean }) {
  const router = useRouter();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [enlace, setEnlace] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);

  const ultima = a.entregas.at(-1) ?? null;
  const quedan = a.maxIntentos === 0 ? null : Math.max(0, a.maxIntentos - a.entregas.length);
  const estado = a.aprobada ? { t: "Aprobada", c: styles.ok } : a.enRevision ? { t: "En revisión", c: "" } : ultima?.estado === "calificada" ? { t: "No aprobada", c: styles.mal } : { t: "Por entregar", c: "" };

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setMensaje(null);
    setEnviando(true);
    try {
      let carga: { path?: string; nombre?: string; enlace?: string };
      if (a.tipo === "video") {
        carga = { enlace };
      } else {
        if (!archivo) return setMensaje({ ok: false, texto: "Elige primero tu documento." });
        const prep = await prepararSubidaEntrega(a.id, archivo.name, archivo.size);
        if (!prep.ok) return setMensaje({ ok: false, texto: prep.error });
        const { error } = await createClient().storage.from("entregas").uploadToSignedUrl(prep.path, prep.token, archivo, { contentType: prep.mime });
        if (error) return setMensaje({ ok: false, texto: "No se pudo subir tu documento. Inténtalo de nuevo." });
        carga = { path: prep.path, nombre: archivo.name };
      }
      const r = await entregarActividad(a.id, carga);
      if (!r.ok) return setMensaje({ ok: false, texto: r.error });
      setMensaje({ ok: true, texto: r.mensaje });
      setArchivo(null);
      setEnlace("");
      router.refresh();
    } catch {
      setMensaje({ ok: false, texto: "Algo salió mal. Inténtalo de nuevo." });
    } finally {
      setEnviando(false);
    }
  }

  const ev = ultima?.evaluacion ?? null;
  return (
    <article className={styles.tarjeta}>
      <div className={styles.cab}>
        <h3>{a.title}</h3>
        <span className={`${styles.estado} ${estado.c}`}>{estado.t}</span>
      </div>
      {a.consigna && <p className={styles.consigna}>{a.consigna}</p>}
      {a.criterios.length > 0 && (
        <details>
          <summary>Cómo te vamos a calificar</summary>
          <ol className={styles.rubrica}>
            {a.criterios.map((c) => (
              <li key={c.nombre}>{c.nombre}</li>
            ))}
          </ol>
          <p className={styles.sub} style={{ marginTop: 8 }}>
            Cada punto va de 1 a 5. Se aprueba con {a.notaAprobacion} de {a.criterios.length * 5} puntos.
          </p>
        </details>
      )}

      {ultima && ultima.estado === "calificada" && (
        <div className={styles.resultado}>
          <b>
            Tu nota del {fecha(ultima.creada)}: {ultima.puntaje} de {a.criterios.length * 5}
          </b>
          {ev?.retroalimentacion && <p>{ev.retroalimentacion}</p>}
          {ev && ev.criterios.some((c) => c.comentario) && (
            <ul>
              {ev.criterios.filter((c) => c.comentario).map((c) => (
                <li key={c.nombre}>
                  <b>{c.nombre} ({c.nota}/5):</b> {c.comentario}
                </li>
              ))}
            </ul>
          )}
          {ev && ev.fortalezas.length > 0 && (
            <p>
              <b>Lo que hiciste bien:</b> {ev.fortalezas.join(" · ")}
            </p>
          )}
          {ev && ev.mejoras.length > 0 && (
            <p>
              <b>Para mejorar:</b> {ev.mejoras.join(" · ")}
            </p>
          )}
        </div>
      )}
      {a.enRevision && <p className={styles.aviso}>Ya recibimos tu entrega. Una persona del equipo la está revisando; te avisaremos en la campanita.</p>}
      {a.aprobada && <p className={styles.aviso}>¡Muy bien! Esta actividad ya está aprobada.</p>}

      {!conSesion ? (
        <Link className={styles.boton} href={`/login?next=${encodeURIComponent("/formacion")}`}>
          Entra para entregar
        </Link>
      ) : a.puedeEntregar ? (
        <form className={styles.form} onSubmit={enviar}>
          {quedan !== null && <p className={styles.sub}>Te {quedan === 1 ? "queda 1 intento" : `quedan ${quedan} intentos`}.</p>}
          {a.tipo === "video" ? (
            <>
              <label htmlFor={`v-${a.id}`}>Enlace de tu video</label>
              <input id={`v-${a.id}`} type="url" required placeholder="https://…" value={enlace} onChange={(e) => setEnlace(e.target.value)} />
              <p className={styles.sub}>Súbelo a YouTube (puede ser «no listado») o a Drive y pega aquí el enlace completo.</p>
            </>
          ) : (
            <>
              <label htmlFor={`d-${a.id}`}>Tu documento (PDF o Word, hasta {MAX_ENTREGA_MB} MB)</label>
              <input id={`d-${a.id}`} type="file" required accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
            </>
          )}
          <button type="submit" className={styles.boton} disabled={enviando}>
            {enviando ? "Enviando…" : "Entregar mi actividad"}
          </button>
        </form>
      ) : !a.aprobada && !a.enRevision ? (
        <p className={styles.error}>Ya usaste todos tus intentos. Si necesitas otra oportunidad, escríbele al equipo.</p>
      ) : null}
      {mensaje && (
        <p role="status" className={mensaje.ok ? styles.aviso : styles.error}>
          {mensaje.texto}
        </p>
      )}
    </article>
  );
}

export function ActividadesCurso({ datos }: { datos: DatosActividades }) {
  const aprobadas = datos.actividades.filter((a) => a.aprobada).length;
  const todasAprobadas = aprobadas === datos.actividades.length;
  const faltanUnidades = datos.unidadesTotal - datos.unidadesHechas;

  return (
    <section className={styles.ac} id="actividades" aria-label="Actividades del curso">
      <h2>Actividades del curso</h2>
      <p className={styles.sub}>
        Para recibir tu certificado aprueba {datos.actividades.length === 1 ? "la actividad" : "las actividades"} y termina todas las unidades.
        {datos.conSesion && ` Llevas ${aprobadas} de ${datos.actividades.length} actividades aprobadas y ${datos.unidadesHechas} de ${datos.unidadesTotal} unidades.`}
      </p>

      {datos.certificado ? (
        <div className={styles.certificado}>
          <h3>¡Tu certificado está listo!</h3>
          <p>Lo puedes ver, imprimir o guardar como PDF cuando quieras.</p>
          <Link className={styles.boton} href={`/certificado/${datos.certificado.codigo}`}>
            Ver mi certificado
          </Link>
        </div>
      ) : (
        datos.conSesion &&
        todasAprobadas &&
        faltanUnidades > 0 && (
          <p className={styles.aviso}>
            ¡Aprobaste todas las actividades! Solo te {faltanUnidades === 1 ? "falta 1 unidad" : `faltan ${faltanUnidades} unidades`} para recibir tu certificado.
          </p>
        )
      )}

      {datos.actividades.map((a) => (
        <Tarjeta key={a.id} a={a} conSesion={datos.conSesion} />
      ))}
    </section>
  );
}
