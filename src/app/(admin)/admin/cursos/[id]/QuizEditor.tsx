"use client";

import { useState } from "react";
import styles from "@/styles/editor-curso.module.css";
import { LETRAS, MAX_OPCIONES, MIN_OPCIONES, leerPreguntas, preguntaNueva, type BloqueDoc, type PreguntaDoc } from "@/lib/cursos/bloques";
import { mover } from "@/lib/cursos/doc";
import { Ico } from "./iconos";

type Quiz = Extract<BloqueDoc, { tipo: "quiz" }>;

const EJEMPLO = `1. ¿Cuál es la capital de Colombia?
a) Medellín
b) Bogotá *
c) Cali
Explicación: Bogotá es la capital desde 1538.

2. ¿Cuánto es 2 + 2?
a) 3
b) 4
c) 5
Respuesta: b`;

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

// Cuestionario de opción múltiple: ajustes, preguntas con 2 a 6 opciones (la letra marca la correcta) y pegado de varias preguntas.
export function QuizEditor({ b, onChange, avisar }: { b: Quiz; onChange: (b: Quiz) => void; avisar: (m: string) => void }) {
  const [pegar, setPegar] = useState<{ texto: string; errores: string[] } | null>(null);
  const [conExplicacion, setConExplicacion] = useState<Set<string>>(() => new Set(b.preguntas.filter((q) => q.explanation).map((q) => q.id)));

  const cambiarPregunta = (id: string, fn: (q: PreguntaDoc) => PreguntaDoc) => onChange({ ...b, preguntas: b.preguntas.map((q) => (q.id === id ? fn(q) : q)) });
  const duplicar = (i: number) => {
    const q = b.preguntas[i];
    onChange({ ...b, preguntas: [...b.preguntas.slice(0, i + 1), { ...q, id: crypto.randomUUID(), options: [...q.options] }, ...b.preguntas.slice(i + 1)] });
  };
  function quitarPregunta(id: string) {
    if (b.preguntas.length === 1) return avisar("El quiz necesita al menos una pregunta");
    onChange({ ...b, preguntas: b.preguntas.filter((q) => q.id !== id) });
  }

  function convertir() {
    if (!pegar) return;
    const { preguntas, errores } = leerPreguntas(pegar.texto);
    if (errores.length > 0) return setPegar({ ...pegar, errores });
    if (preguntas.length === 0) return avisar("No se encontró ninguna pregunta. Revisa el formato del ejemplo.");
    if (preguntas.length > 60) return avisar("Son demasiadas preguntas (máximo 60 de una vez).");
    // Si solo había la pregunta vacía que nace con el cuestionario, se reemplaza por las pegadas.
    const base = b.preguntas.length === 1 && !b.preguntas[0].question.trim() && b.preguntas[0].options.every((o) => !o.trim()) ? [] : b.preguntas;
    onChange({ ...b, preguntas: [...base, ...preguntas.map((q) => ({ id: crypto.randomUUID(), ...q }))] });
    avisar(`${preguntas.length} ${preguntas.length === 1 ? "pregunta agregada" : "preguntas agregadas"}`);
    setPegar(null);
  }

  return (
    <>
      <div className={styles.quizConf}>
        <div className={styles.campo}>
          <label htmlFor={`min-${b.id}`}>Nota mínima (%)</label>
          <input id={`min-${b.id}`} className={styles.input} type="number" min={1} max={100} value={b.minimo} onChange={(e) => onChange({ ...b, minimo: Math.max(1, Math.min(100, Math.round(Number(e.target.value)) || 1)) })} />
        </div>
        <div className={styles.campo}>
          <label htmlFor={`int-${b.id}`}>Intentos</label>
          <select id={`int-${b.id}`} className={styles.select} value={b.intentos} onChange={(e) => onChange({ ...b, intentos: Number(e.target.value) })}>
            <option value={1}>1 intento</option>
            <option value={2}>2 intentos</option>
            <option value={3}>3 intentos</option>
            <option value={0}>Ilimitados</option>
          </select>
        </div>
        <Interruptor activo={b.mezclar} onChange={(v) => onChange({ ...b, mezclar: v })} titulo="Mezclar preguntas" ayuda="Orden distinto cada vez" />
        <Interruptor activo={b.mostrar} onChange={(v) => onChange({ ...b, mostrar: v })} titulo="Mostrar respuestas" ayuda="Al aprobar el quiz" />
      </div>

      {b.preguntas.map((q, i) => (
        <div key={q.id} className={styles.pregunta}>
          <div className={styles.preguntaCab}>
            <b>PREGUNTA {i + 1}</b>
            <button type="button" className={styles.iconBtn} aria-label="Subir pregunta" disabled={i === 0} onClick={() => onChange({ ...b, preguntas: mover(b.preguntas, i, -1) })}>
              <Ico k="subir" />
            </button>
            <button type="button" className={styles.iconBtn} aria-label="Bajar pregunta" disabled={i === b.preguntas.length - 1} onClick={() => onChange({ ...b, preguntas: mover(b.preguntas, i, 1) })}>
              <Ico k="bajar" />
            </button>
            <button type="button" className={styles.iconBtn} aria-label="Duplicar pregunta" onClick={() => duplicar(i)}>
              <Ico k="copiar" />
            </button>
            <button type="button" className={`${styles.iconBtn} ${styles.iconBtnPeligro}`} aria-label="Eliminar pregunta" onClick={() => quitarPregunta(q.id)}>
              <Ico k="borrar" />
            </button>
          </div>
          <textarea className={styles.textarea} rows={2} aria-label={`Texto de la pregunta ${i + 1}`} value={q.question} maxLength={4000} placeholder="Escribe la pregunta (puede llevar un contexto largo)…" onChange={(e) => cambiarPregunta(q.id, (x) => ({ ...x, question: e.target.value }))} />
          {q.options.map((o, k) => (
            <div key={k} className={styles.opc}>
              <button type="button" className={styles.opcLetra} aria-pressed={q.correctIndex === k} title="Marcar como respuesta correcta" aria-label={`Marcar la opción ${LETRAS[k]} como correcta`} onClick={() => cambiarPregunta(q.id, (x) => ({ ...x, correctIndex: k }))}>
                {LETRAS[k]}
              </button>
              <input className={styles.input} aria-label={`Opción ${LETRAS[k]}`} value={o} maxLength={600} placeholder={`Opción ${LETRAS[k]}`} onChange={(e) => cambiarPregunta(q.id, (x) => ({ ...x, options: x.options.map((y, j) => (j === k ? e.target.value : y)) }))} />
              <button
                type="button"
                className={`${styles.iconBtn} ${styles.iconBtnPeligro}`}
                aria-label={`Quitar la opción ${LETRAS[k]}`}
                disabled={q.options.length <= MIN_OPCIONES}
                onClick={() =>
                  cambiarPregunta(q.id, (x) => {
                    const options = x.options.filter((_, j) => j !== k);
                    const c = x.correctIndex >= options.length || x.correctIndex === k ? 0 : x.correctIndex > k ? x.correctIndex - 1 : x.correctIndex;
                    return { ...x, options, correctIndex: c };
                  })
                }
              >
                <Ico k="x" />
              </button>
            </div>
          ))}
          <div className={styles.filaAcc}>
            {q.options.length < MAX_OPCIONES && (
              <button type="button" className={`${styles.btn} ${styles.btnSm} ${styles.btnGhost}`} onClick={() => cambiarPregunta(q.id, (x) => ({ ...x, options: [...x.options, ""] }))}>
                <Ico k="mas" size={16} />
                Agregar opción
              </button>
            )}
            {!conExplicacion.has(q.id) && (
              <button type="button" className={`${styles.btn} ${styles.btnSm} ${styles.btnGhost}`} onClick={() => setConExplicacion((s) => new Set(s).add(q.id))}>
                <Ico k="mas" size={16} />
                Explicación (opcional)
              </button>
            )}
            <span className={styles.ayudaLinea}>
              <Ico k="info" size={14} />
              Toca la letra para marcar la respuesta correcta.
            </span>
          </div>
          {conExplicacion.has(q.id) && (
            <div className={styles.campo}>
              <label htmlFor={`exp-${q.id}`}>Explicación (se muestra al aprobar, si activaste «Mostrar respuestas»)</label>
              <textarea id={`exp-${q.id}`} className={styles.textarea} rows={2} value={q.explanation} maxLength={2000} onChange={(e) => cambiarPregunta(q.id, (x) => ({ ...x, explanation: e.target.value }))} />
            </div>
          )}
        </div>
      ))}

      <div className={styles.filaAcc}>
        <button type="button" className={styles.btn} onClick={() => onChange({ ...b, preguntas: [...b.preguntas, preguntaNueva(crypto.randomUUID())] })}>
          <Ico k="mas" size={16} />
          Agregar pregunta
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={() => setPegar(pegar ? null : { texto: "", errores: [] })}>
          Pegar varias desde un texto
        </button>
      </div>

      {pegar && (
        <div className={styles.pegar}>
          <div className={styles.campo}>
            <label htmlFor={`peg-${b.id}`}>Pega tus preguntas</label>
            <textarea id={`peg-${b.id}`} className={styles.textarea} style={{ minHeight: 220 }} value={pegar.texto} placeholder="Pega aquí el texto…" onChange={(e) => setPegar({ texto: e.target.value, errores: [] })} />
            {pegar.errores.length > 0 && (
              <ul className={styles.errores}>
                {pegar.errores.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
            <div className={styles.filaAcc}>
              <button type="button" className={`${styles.btn} ${styles.btnPri} ${styles.btnSm}`} onClick={convertir}>
                Convertir en preguntas
              </button>
              <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => setPegar(null)}>
                Cancelar
              </button>
            </div>
          </div>
          <div>
            <span className={styles.etq}>Formato</span>
            <pre>{EJEMPLO}</pre>
            <p className={styles.ayuda}>Marca la correcta con un asterisco (*) al final, o con una línea «Respuesta: b». La «Explicación:» es opcional. De 2 a 6 opciones por pregunta.</p>
          </div>
        </div>
      )}
    </>
  );
}
