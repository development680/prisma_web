"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "@/styles/admin.module.css";
import { Drawer } from "../../Drawer";
import { EditButton, DeleteButton, EmptyState, PlusIcon } from "../../SharedUi";
import { useAdminUi } from "../../AdminUiContext";
import { eliminarActividad, getActividadesAdmin, guardarActividad } from "@/lib/admin/actividades-actions";
import { MAX_CRITERIOS, NIVELES, notaMaxima, notaSugerida, type ActividadAdmin, type Criterio } from "@/lib/actividades-tipos";

type Form = { id?: string; title: string; tipo: "documento" | "video"; consigna: string; criterios: Criterio[]; notaAprobacion: string; maxIntentos: string; usaIa: boolean; activa: boolean };

const criterioVacio = (): Criterio => ({ nombre: "", niveles: ["", "", "", "", ""] });
const nuevaActividad = (): Form => ({ title: "", tipo: "documento", consigna: "", criterios: [criterioVacio()], notaAprobacion: "4", maxIntentos: "3", usaIa: false, activa: true });

// Las actividades calificadas de un curso. Se guardan al instante (no dependen del botón «Guardar» del curso).
export function ActividadesEditor({ cursoId }: { cursoId: string }) {
  const { confirmDelete, notify } = useAdminUi();
  const [datos, setDatos] = useState<{ items: ActividadAdmin[]; falta: boolean; ia: boolean; error?: string } | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => setDatos(await getActividadesAdmin(cursoId)), [cursoId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de las actividades
    cargar();
  }, [cargar]);

  function editar(a: ActividadAdmin) {
    setForm({ id: a.id, title: a.title, tipo: a.tipo, consigna: a.consigna, criterios: a.criterios.map((c) => ({ nombre: c.nombre, niveles: [...c.niveles] })), notaAprobacion: String(a.notaAprobacion), maxIntentos: String(a.maxIntentos), usaIa: a.usaIa, activa: a.activa });
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setGuardando(true);
    const r = await guardarActividad(cursoId, { id: form.id, title: form.title, tipo: form.tipo, consigna: form.consigna, criterios: form.criterios, notaAprobacion: Number(form.notaAprobacion), maxIntentos: Number(form.maxIntentos), usaIa: form.usaIa, activa: form.activa });
    setGuardando(false);
    if (!r.ok) return notify(r.error);
    setForm(null);
    notify(form.id ? "Actividad guardada" : "Actividad creada");
    cargar();
  }

  async function quitar(a: ActividadAdmin) {
    const ok = await confirmDelete({ title: "¿Eliminar esta actividad?", message: `Vas a eliminar «${a.title}» con todas las entregas y calificaciones de las personas. No se puede deshacer.` });
    if (!ok) return;
    const r = await eliminarActividad(cursoId, a.id);
    notify(r.ok ? "Actividad eliminada" : r.error);
    if (r.ok) cargar();
  }

  const cambiarCriterio = (i: number, fn: (c: Criterio) => Criterio) => setForm((f) => (f ? { ...f, criterios: f.criterios.map((c, k) => (k === i ? fn(c) : c)) } : f));

  if (!datos) return <p>Cargando actividades…</p>;
  if (datos.falta) return <EmptyState title="Falta un paso en la base de datos" text="Esta pantalla necesita la migración 34 (archivo supabase/migraciones/34-actividades-certificados.sql). Pégala en el editor SQL de Supabase, ejecútala y recarga la página." />;
  if (datos.error) return <EmptyState title="No se pudieron leer las actividades" text={datos.error} />;

  return (
    <div>
      <div className={styles.panelT}>
        <div>
          <h2 style={{ fontSize: "1.25rem" }}>Actividades calificadas</h2>
          <small>Las personas entregan un documento o un video y reciben una nota según tu rúbrica. Al aprobar todas las actividades y terminar todas las unidades, reciben su certificado. Estos cambios se guardan al instante.</small>
        </div>
        <button type="button" className={`${styles.btn} ${styles.btnP}`} onClick={() => setForm(nuevaActividad())}>
          <PlusIcon />
          Nueva actividad
        </button>
      </div>

      {datos.items.length === 0 ? (
        <EmptyState title="Este curso todavía no tiene actividades" text="Sin actividades el curso no entrega certificado automático (tú puedes emitirlo a mano desde Participantes o Certificados)." actionLabel="Nueva actividad" onAction={() => setForm(nuevaActividad())} />
      ) : (
        <div className={styles.filas}>
          {datos.items.map((a) => (
            <div key={a.id} className={styles.fila}>
              <div className={styles.filaCuerpo}>
                <h3>
                  {a.title} <span className={`${styles.badge} ${a.activa ? styles.badgeOk : styles.badgeOff}`}>{a.activa ? "Activa" : "Oculta"}</span>{" "}
                  {a.porCalificar > 0 && <span className={styles.badge}>{a.porCalificar} por calificar</span>}
                </h3>
                {a.consigna && <p>{a.consigna.slice(0, 180)}{a.consigna.length > 180 ? "…" : ""}</p>}
                <div className={styles.filaMeta}>
                  <span>{a.tipo === "documento" ? "Entrega un documento" : "Entrega un video"}</span>
                  <span>{a.criterios.length} {a.criterios.length === 1 ? "criterio" : "criterios"}</span>
                  <span>Aprueba con {a.notaAprobacion} de {notaMaxima(a.criterios)}</span>
                  <span>{a.maxIntentos === 0 ? "Intentos sin límite" : `${a.maxIntentos} ${a.maxIntentos === 1 ? "intento" : "intentos"}`}</span>
                  {a.usaIa && <span>Calificada con IA</span>}
                </div>
              </div>
              <div className={styles.filaAcc}>
                <EditButton onClick={() => editar(a)} />
                <DeleteButton onClick={() => quitar(a)} />
              </div>
            </div>
          ))}
        </div>
      )}

      <Drawer
        grande
        open={!!form}
        eyebrow={form?.id ? "Editar" : "Nueva"}
        title="Actividad calificada"
        onClose={() => setForm(null)}
        footer={
          <>
            <button type="submit" form="actividad-form" disabled={guardando} className={`${styles.btn} ${styles.btnP}`}>
              {guardando ? "Guardando…" : "Guardar actividad"}
            </button>
            <button type="button" className={`${styles.btn} ${styles.btnG}`} onClick={() => setForm(null)}>
              Cancelar
            </button>
          </>
        }
      >
        {form && (
          <form id="actividad-form" onSubmit={guardar} className={styles.form}>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="ac-titulo">Nombre de la actividad</label>
              <input id="ac-titulo" required maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ej: Tu plan de acción personal" />
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label>¿Qué entrega la persona?</label>
              <div className={styles.seg}>
                <label>
                  <input type="radio" checked={form.tipo === "documento"} onChange={() => setForm({ ...form, tipo: "documento" })} />
                  <span>Un documento (PDF o Word)</span>
                </label>
                <label>
                  <input type="radio" checked={form.tipo === "video"} onChange={() => setForm({ ...form, tipo: "video", usaIa: false })} />
                  <span>Un video (enlace)</span>
                </label>
              </div>
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="ac-consigna">Consigna</label>
              <textarea id="ac-consigna" maxLength={4000} value={form.consigna} onChange={(e) => setForm({ ...form, consigna: e.target.value })} placeholder="Qué debe hacer la persona. La ve ella, y la IA la usa como contexto." style={{ minHeight: 130 }} />
            </div>

            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label>Rúbrica ({form.criterios.length} de {MAX_CRITERIOS} criterios)</label>
              <small style={{ color: "var(--ink-muted)" }}>Cada criterio se califica de 5 (el mejor) a 1. Describe qué significa cada nivel: ayuda a calificar parejo y la IA lo usa.</small>
              <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
                {form.criterios.map((c, i) => (
                  <div key={i} style={{ border: "1px solid var(--hair-2)", borderRadius: 14, padding: 12, display: "grid", gap: 8 }}>
                    <div style={{ display: "flex", gap: 8 }}>
                      <input aria-label={`Nombre del criterio ${i + 1}`} required maxLength={120} value={c.nombre} onChange={(e) => cambiarCriterio(i, (x) => ({ ...x, nombre: e.target.value }))} placeholder={`Criterio ${i + 1} (ej: Claridad)`} style={{ flex: 1, minHeight: 44, padding: "0 14px", borderRadius: 12, border: "1px solid var(--hair-2)", background: "var(--surface-1)", color: "var(--ink)", font: "inherit" }} />
                      {form.criterios.length > 1 && (
                        <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} onClick={() => setForm({ ...form, criterios: form.criterios.filter((_, k) => k !== i) })}>
                          Quitar
                        </button>
                      )}
                    </div>
                    <details>
                      <summary style={{ cursor: "pointer", fontWeight: 700 }}>Describir los 5 niveles</summary>
                      <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                        {NIVELES.map((n, k) => (
                          <label key={n} style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 8, alignItems: "center" }}>
                            <b>{n}</b>
                            <input aria-label={`Nivel ${n} del criterio ${i + 1}`} maxLength={400} value={c.niveles[k] ?? ""} onChange={(e) => cambiarCriterio(i, (x) => ({ ...x, niveles: x.niveles.map((t, j) => (j === k ? e.target.value : t)) }))} placeholder={n === 5 ? "Excelente: …" : n === 1 ? "No cumple: …" : ""} style={{ minHeight: 40, padding: "0 12px", borderRadius: 10, border: "1px solid var(--hair-2)", background: "var(--surface-1)", color: "var(--ink)", font: "inherit" }} />
                          </label>
                        ))}
                      </div>
                    </details>
                  </div>
                ))}
                {form.criterios.length < MAX_CRITERIOS && (
                  <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} style={{ justifySelf: "start" }} onClick={() => setForm({ ...form, criterios: [...form.criterios, criterioVacio()] })}>
                    <PlusIcon />
                    Agregar criterio
                  </button>
                )}
              </div>
            </div>

            <div className={styles.campo}>
              <label htmlFor="ac-nota">Nota para aprobar (de {notaMaxima(form.criterios)})</label>
              <input id="ac-nota" type="number" required min={1} max={notaMaxima(form.criterios)} value={form.notaAprobacion} onChange={(e) => setForm({ ...form, notaAprobacion: e.target.value })} />
              <small>
                Sugerida: {notaSugerida(form.criterios.length)} (80 %).{" "}
                <button type="button" className={styles.enlaceBtn} onClick={() => setForm({ ...form, notaAprobacion: String(notaSugerida(form.criterios.length)) })}>
                  Usarla
                </button>
              </small>
            </div>
            <div className={styles.campo}>
              <label htmlFor="ac-int">Intentos permitidos</label>
              <input id="ac-int" type="number" required min={0} max={20} value={form.maxIntentos} onChange={(e) => setForm({ ...form, maxIntentos: e.target.value })} />
              <small>0 = sin límite.</small>
            </div>
            <label className={styles.campoFull} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontWeight: 700 }}>
              <input type="checkbox" checked={form.usaIa} disabled={form.tipo !== "documento" || !datos.ia} onChange={(e) => setForm({ ...form, usaIa: e.target.checked })} />
              <span>
                Calificar con IA (solo PDF)
                <br />
                <small style={{ color: "var(--ink-muted)", fontWeight: 500 }}>
                  {!datos.ia ? "No está activada: falta la clave GEMINI_API_KEY en el servidor. Mientras tanto todas se califican a mano en Calificaciones." : form.tipo !== "documento" ? "Los videos siempre se califican a mano." : "Si la IA no puede calificar una entrega, queda para calificarla a mano. Siempre puedes ajustar la nota."}
                </small>
              </span>
            </label>
            <label className={styles.campoFull} style={{ display: "flex", gap: 10, alignItems: "center", fontWeight: 700 }}>
              <input type="checkbox" checked={form.activa} onChange={(e) => setForm({ ...form, activa: e.target.checked })} />
              Activa (las personas la ven en el curso)
            </label>
          </form>
        )}
      </Drawer>
    </div>
  );
}
