"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/admin.module.css";
import { Drawer } from "../Drawer";
import { Chip, EmptyState } from "../SharedUi";
import { useAdminUi } from "../AdminUiContext";
import { calificarEntrega, urlEntrega, type EntregaAdmin } from "@/lib/admin/actividades-actions";
import { NIVELES, notaMaxima } from "@/lib/actividades-tipos";

type Filtro = "por_calificar" | "calificadas" | "todas";
type Form = { entrega: EntregaAdmin; notas: (number | null)[]; comentarios: string[]; retro: string };

const fecha = (iso: string) => new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function CalificacionesClient({ items, falta, error }: { items: EntregaAdmin[]; falta: boolean; error?: string }) {
  const router = useRouter();
  const { notify } = useAdminUi();
  const [filtro, setFiltro] = useState<Filtro>("por_calificar");
  const [texto, setTexto] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [guardando, setGuardando] = useState(false);

  const porCalificar = items.filter((i) => i.estado === "en_revision").length;
  const visibles = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return items.filter((i) => (filtro === "todas" || (filtro === "por_calificar" ? i.estado === "en_revision" : i.estado === "calificada")) && (!t || `${i.persona} ${i.correo} ${i.actividadTitulo} ${i.cursoTitulo}`.toLowerCase().includes(t)));
  }, [items, filtro, texto]);

  function abrir(e: EntregaAdmin) {
    setForm({ entrega: e, notas: e.criterios.map((_, i) => e.evaluacion?.criterios[i]?.nota ?? null), comentarios: e.criterios.map((_, i) => e.evaluacion?.criterios[i]?.comentario ?? ""), retro: e.evaluacion?.retroalimentacion ?? "" });
  }

  async function abrirDocumento(id: string) {
    const r = await urlEntrega(id);
    if (r.ok) window.open(r.url, "_blank", "noopener,noreferrer");
    else notify(r.error);
  }

  async function guardar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!form) return;
    if (form.notas.some((n) => n === null)) return notify("Falta calificar algún criterio.");
    setGuardando(true);
    const r = await calificarEntrega(form.entrega.id, form.notas.map((n, i) => ({ nota: n as number, comentario: form.comentarios[i] })), form.retro);
    setGuardando(false);
    if (!r.ok) return notify(r.error);
    setForm(null);
    notify(r.aprobada ? `Calificada: ${r.puntaje} puntos, aprobó` : `Calificada: ${r.puntaje} puntos, no aprobó`);
    router.refresh();
  }

  const total = form ? form.notas.reduce<number>((s, n) => s + (n ?? 0), 0) : 0;
  const e = form?.entrega;

  return (
    <div>
      <div className={styles.cab}>
        <div>
          <div className={styles.eyebrow}>Personas</div>
          <h1>Calificaciones</h1>
          <p>Las entregas de las actividades de los cursos. Califica cada criterio de 1 a 5 según la rúbrica; la persona recibe un aviso en su campanita.</p>
        </div>
      </div>

      {falta ? (
        <EmptyState title="Falta un paso en la base de datos" text="Esta pantalla necesita la migración 34 (archivo supabase/migraciones/34-actividades-certificados.sql). Pégala en el editor SQL de Supabase, ejecútala y recarga esta página." />
      ) : error ? (
        <EmptyState title="No se pudieron leer las entregas" text={error} />
      ) : items.length === 0 ? (
        <EmptyState title="Todavía no hay entregas" text="Cuando alguien entregue una actividad de un curso, aparecerá aquí." />
      ) : (
        <>
          <div className={styles.chips}>
            <Chip active={filtro === "por_calificar"} onClick={() => setFiltro("por_calificar")} count={porCalificar}>
              Por calificar
            </Chip>
            <Chip active={filtro === "calificadas"} onClick={() => setFiltro("calificadas")} count={items.length - porCalificar}>
              Calificadas
            </Chip>
            <Chip active={filtro === "todas"} onClick={() => setFiltro("todas")} count={items.length}>
              Todas
            </Chip>
          </div>
          <div style={{ margin: "12px 0 16px" }}>
            <input aria-label="Buscar" placeholder="Buscar por persona, correo, actividad o curso" value={texto} onChange={(ev) => setTexto(ev.target.value)} style={{ width: "100%", minHeight: 46, padding: "0 16px", borderRadius: 14, border: "1px solid var(--hair-2)", background: "var(--surface-1)", color: "var(--ink)", font: "inherit" }} />
          </div>

          {visibles.length === 0 ? (
            <EmptyState title={filtro === "por_calificar" ? "No hay entregas por calificar" : "Nada coincide con tu búsqueda"} text={filtro === "por_calificar" ? "Estás al día." : "Prueba con otro filtro."} />
          ) : (
            <div className={styles.filas}>
              {visibles.map((i) => (
                <div key={i.id} className={styles.fila}>
                  <div className={styles.filaCuerpo}>
                    <h3>
                      {i.persona}{" "}
                      <span className={`${styles.badge} ${i.estado === "en_revision" ? "" : i.aprobada ? styles.badgeOk : styles.badgeOff}`}>{i.estado === "en_revision" ? "Por calificar" : i.aprobada ? `Aprobó · ${i.puntaje}/${notaMaxima(i.criterios)}` : `No aprobó · ${i.puntaje}/${notaMaxima(i.criterios)}`}</span>
                      {i.origen === "ia" && (
                        <>
                          {" "}
                          <span className={styles.badge}>Nota de la IA</span>
                        </>
                      )}
                    </h3>
                    <p>
                      {i.actividadTitulo} · {i.cursoTitulo}
                    </p>
                    <div className={styles.filaMeta}>
                      <span>{i.correo}</span>
                      <span>Intento {i.intento}</span>
                      <span>{fecha(i.creada)}</span>
                    </div>
                  </div>
                  <div className={styles.filaAcc}>
                    <button type="button" className={`${styles.btn} ${i.estado === "en_revision" ? styles.btnP : styles.btnG} ${styles.btnMini}`} onClick={() => abrir(i)}>
                      {i.estado === "en_revision" ? "Calificar" : i.origen === "ia" ? "Revisar / ajustar" : "Ver / ajustar"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Drawer
        grande
        open={!!form}
        eyebrow={e ? `${e.persona} · intento ${e.intento}` : ""}
        title={e?.actividadTitulo ?? ""}
        onClose={() => setForm(null)}
        footer={
          <>
            <button type="submit" form="calificar-form" disabled={guardando} className={`${styles.btn} ${styles.btnP}`}>
              {guardando ? "Guardando…" : `Guardar calificación (${total} de ${e ? notaMaxima(e.criterios) : 0})`}
            </button>
            <button type="button" className={`${styles.btn} ${styles.btnG}`} onClick={() => setForm(null)}>
              Cancelar
            </button>
          </>
        }
      >
        {form && e && (
          <form id="calificar-form" onSubmit={guardar} className={styles.form}>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label>Lo que entregó</label>
              {e.tipo === "video" && e.enlace ? (
                <a className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} style={{ justifySelf: "start" }} href={e.enlace} target="_blank" rel="noopener noreferrer">
                  Abrir el video ↗
                </a>
              ) : (
                <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} style={{ justifySelf: "start" }} onClick={() => abrirDocumento(e.id)}>
                  Abrir «{e.archivoNombre ?? "documento"}» ↗
                </button>
              )}
              <small style={{ color: "var(--ink-muted)" }}>
                Se aprueba con {e.notaAprobacion} de {notaMaxima(e.criterios)} puntos.{e.origen === "ia" ? " La nota de la IA ya está puesta: ajústala si hace falta." : ""}
              </small>
            </div>

            {e.criterios.map((c, i) => (
              <div key={i} className={`${styles.campo} ${styles.campoFull}`} style={{ border: "1px solid var(--hair-2)", borderRadius: 14, padding: 12 }}>
                <label>{c.nombre}</label>
                <div className={styles.seg} role="radiogroup" aria-label={`Nota de ${c.nombre}`}>
                  {NIVELES.map((n, k) => (
                    <label key={n} title={c.niveles[k] || undefined}>
                      <input type="radio" name={`n${i}`} checked={form.notas[i] === n} onChange={() => setForm({ ...form, notas: form.notas.map((x, j) => (j === i ? n : x)) })} />
                      <span>{n}</span>
                    </label>
                  ))}
                </div>
                {form.notas[i] !== null && c.niveles[5 - (form.notas[i] as number)] && <small style={{ color: "var(--ink-muted)" }}>Nivel {form.notas[i]}: {c.niveles[5 - (form.notas[i] as number)]}</small>}
                <input aria-label={`Comentario sobre ${c.nombre}`} maxLength={600} value={form.comentarios[i]} onChange={(ev) => setForm({ ...form, comentarios: form.comentarios.map((x, j) => (j === i ? ev.target.value : x)) })} placeholder="Comentario (opcional)" style={{ minHeight: 42, padding: "0 12px", borderRadius: 10, border: "1px solid var(--hair-2)", background: "var(--surface-1)", color: "var(--ink)", font: "inherit" }} />
              </div>
            ))}

            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="ca-retro">Mensaje general para la persona (opcional)</label>
              <textarea id="ca-retro" maxLength={1500} value={form.retro} onChange={(ev) => setForm({ ...form, retro: ev.target.value })} placeholder="Qué hizo bien y qué puede mejorar. Lo verá en su curso." />
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
