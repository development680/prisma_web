"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/admin.module.css";
import { Drawer } from "../Drawer";
import { EditButton, DeleteButton, EmptyState, PlusIcon } from "../SharedUi";
import { useAdminUi } from "../AdminUiContext";
import { eliminarRecordatorio, enviarRecordatorioAhora, guardarRecordatorio, type Audiencia, type DatosRecordatorios, type RecordatorioAdmin } from "@/lib/admin/recordatorios-actions";

type Form = { id?: string; titulo: string; cuerpo: string; enlace: string; audiencia: Audiencia; cursos: string[]; cuando: "ahora" | "programar"; fecha: string };

const vacio = (): Form => ({ titulo: "", cuerpo: "", enlace: "", audiencia: "todos", cursos: [], cuando: "ahora", fecha: "" });

const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

// <input type="datetime-local"> trabaja con la hora local sin zona: se convierte desde y hacia ISO.
const aLocal = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function RecordatoriosClient({ datos }: { datos: DatosRecordatorios }) {
  const router = useRouter();
  const { confirmDelete, notify } = useAdminUi();
  const [form, setForm] = useState<Form | null>(null);
  const [guardando, setGuardando] = useState(false);

  const nombreCurso = (id: string) => datos.cursos.find((c) => c.id === id)?.titulo ?? "Curso eliminado";
  const destinatarios = (r: { audiencia: Audiencia; cursos: string[] }) => (r.audiencia === "todos" ? "Todas las personas" : r.audiencia === "miembros" ? "Solo miembros" : `Quienes empezaron: ${r.cursos.map(nombreCurso).join(", ")}`);

  function abrirEditar(r: RecordatorioAdmin) {
    setForm({ id: r.id, titulo: r.titulo, cuerpo: r.cuerpo, enlace: r.enlace ?? "", audiencia: r.audiencia, cursos: r.cursos, cuando: "programar", fecha: aLocal(r.enviarEn) });
  }

  async function enviar() {
    if (!form) return;
    if (form.cuando === "programar" && !form.fecha) return notify("Elige la fecha y la hora del envío.");
    // Antes de mandarlo a muchas personas se confirma: un aviso enviado no se puede retirar.
    if (form.cuando === "ahora") {
      const quienes = form.audiencia === "todos" ? `a las ${datos.totalPersonas} personas con cuenta` : form.audiencia === "miembros" ? `a las ${datos.totalMiembros} personas con membresía` : "a quienes ya empezaron los cursos elegidos";
      const ok = await confirmDelete({ title: "¿Enviar ahora?", message: `«${form.titulo}» llegará ${quienes}. Un aviso enviado no se puede retirar.`, confirmLabel: "Sí, enviar", peligro: false });
      if (!ok) return;
    }
    setGuardando(true);
    const fd = new FormData();
    if (form.id) fd.set("id", form.id);
    fd.set("titulo", form.titulo);
    fd.set("cuerpo", form.cuerpo);
    fd.set("enlace", form.enlace);
    fd.set("audiencia", form.audiencia);
    fd.set("cursos", form.cursos.join(","));
    fd.set("cuando", form.cuando === "ahora" ? "ahora" : new Date(form.fecha).toISOString());
    const r = await guardarRecordatorio(fd);
    setGuardando(false);
    if (!r.ok) return notify(r.error);
    setForm(null);
    notify(r.enviado ? `Enviado a ${r.personas} ${r.personas === 1 ? "persona" : "personas"}` : "Programado: saldrá a la hora elegida");
    router.refresh();
  }

  async function enviarYa(r: RecordatorioAdmin) {
    const ok = await confirmDelete({ title: "¿Enviar ahora?", message: `«${r.titulo}» llegará de inmediato a: ${destinatarios(r).toLowerCase()}. Un aviso enviado no se puede retirar.`, confirmLabel: "Sí, enviar", peligro: false });
    if (!ok) return;
    const x = await enviarRecordatorioAhora(r.id);
    notify(x.ok ? `Enviado a ${x.personas} ${x.personas === 1 ? "persona" : "personas"}` : (x.error ?? "No se pudo enviar"));
    router.refresh();
  }

  async function eliminar(r: RecordatorioAdmin) {
    const ok = await confirmDelete({ title: "¿Eliminar este recordatorio?", message: `Vas a eliminar «${r.titulo}». Como aún no se envió, nadie lo recibirá.` });
    if (!ok) return;
    const x = await eliminarRecordatorio(r.id);
    notify(x.ok ? "Recordatorio eliminado" : (x.error ?? "No se pudo eliminar"));
    router.refresh();
  }

  const pendientes = datos.items.filter((i) => !i.enviado);
  const enviados = datos.items.filter((i) => i.enviado);

  const fila = (r: RecordatorioAdmin) => (
    <div key={r.id} className={styles.fila}>
      <div className={styles.filaCuerpo}>
        <h3>
          {r.titulo}{" "}
          <span className={`${styles.badge} ${r.enviado ? styles.badgeOk : styles.badgeAviso}`}>{r.enviado ? `Enviado a ${r.personas}` : "Programado"}</span>
        </h3>
        {r.cuerpo && <p>{r.cuerpo}</p>}
        <div className={styles.filaMeta}>
          <span>{destinatarios(r)}</span>
          <span>{r.enviado && r.enviadoEn ? `Salió ${fechaHora(r.enviadoEn)}` : `Sale ${fechaHora(r.enviarEn)}`}</span>
          {r.enlace && <span>Enlace: {r.enlace}</span>}
        </div>
      </div>
      {!r.enviado && (
        <div className={styles.filaAcc}>
          <button type="button" className={`${styles.btn} ${styles.btnP} ${styles.btnMini}`} onClick={() => enviarYa(r)}>
            Enviar ahora
          </button>
          <EditButton onClick={() => abrirEditar(r)} />
          <DeleteButton onClick={() => eliminar(r)} />
        </div>
      )}
    </div>
  );

  return (
    <div>
      <div className={styles.cab}>
        <div>
          <div className={styles.eyebrow}>Personas</div>
          <h1>Recordatorios</h1>
          <p>Mensajes del equipo que llegan a la campanita de PRISMA. Puedes enviarlos ya o programarlos.</p>
        </div>
        <div className={styles.cabAcc}>
          <button type="button" className={`${styles.btn} ${styles.btnP}`} onClick={() => setForm(vacio())} disabled={datos.falta}>
            <PlusIcon />
            Nuevo recordatorio
          </button>
        </div>
      </div>

      {datos.falta ? (
        <EmptyState title="Falta un paso en la base de datos" text="Esta pantalla necesita la migración 33 (archivo supabase/migraciones/33-recursos-recordatorios.sql). Pégala en el editor SQL de Supabase, ejecútala y recarga esta página." />
      ) : datos.error ? (
        <EmptyState title="No se pudo leer los recordatorios" text={datos.error} />
      ) : datos.items.length === 0 ? (
        <EmptyState title="Todavía no has enviado recordatorios" text="Escribe tu primer mensaje: puede llegar a todas las personas, solo a los miembros o a quienes ya empezaron un curso." actionLabel="Nuevo recordatorio" onAction={() => setForm(vacio())} />
      ) : (
        <>
          {pendientes.length > 0 && (
            <>
              <h2 style={{ fontSize: "1.05rem", margin: "4px 0 12px" }}>Por enviar ({pendientes.length})</h2>
              <div className={styles.filas}>{pendientes.map(fila)}</div>
            </>
          )}
          {enviados.length > 0 && (
            <>
              <h2 style={{ fontSize: "1.05rem", margin: "24px 0 12px" }}>Historial ({enviados.length})</h2>
              <div className={styles.filas}>{enviados.map(fila)}</div>
            </>
          )}
        </>
      )}

      <Drawer
        open={!!form}
        grande
        eyebrow={form?.id ? "Editar" : "Nuevo"}
        title={form?.id ? "Datos del recordatorio" : "Nuevo recordatorio"}
        onClose={() => setForm(null)}
        footer={
          <>
            <button type="button" disabled={guardando} className={`${styles.btn} ${styles.btnP}`} onClick={enviar}>
              {guardando ? "Guardando…" : form?.cuando === "programar" ? (form?.id ? "Guardar cambios" : "Programar") : "Enviar ahora"}
            </button>
            <button type="button" className={`${styles.btn} ${styles.btnG}`} onClick={() => setForm(null)}>
              Cancelar
            </button>
          </>
        }
      >
        {form && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              enviar();
            }}
            className={styles.form}
          >
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="rm-titulo">Título</label>
              <input id="rm-titulo" required maxLength={120} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ej: Hoy empieza el taller de memoria" />
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="rm-cuerpo">Mensaje</label>
              <textarea id="rm-cuerpo" maxLength={1000} value={form.cuerpo} onChange={(e) => setForm({ ...form, cuerpo: e.target.value })} placeholder="Una o dos frases claras." />
              <small style={{ color: "var(--ink-muted)" }}>{form.cuerpo.length}/1000</small>
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="rm-enlace">Enlace (opcional)</label>
              <input id="rm-enlace" maxLength={500} value={form.enlace} onChange={(e) => setForm({ ...form, enlace: e.target.value })} placeholder="/formacion  ·  o  ·  https://…" />
              <small style={{ color: "var(--ink-muted)" }}>Una página de PRISMA (empieza por «/», por ejemplo /podcast) o un enlace seguro (https://). Al tocar el aviso, la persona va allí.</small>
            </div>

            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label>¿A quién le llega?</label>
              <div className={styles.seg}>
                <label>
                  <input type="radio" checked={form.audiencia === "todos"} onChange={() => setForm({ ...form, audiencia: "todos" })} />
                  <span>Todas las personas ({datos.totalPersonas})</span>
                </label>
                <label>
                  <input type="radio" checked={form.audiencia === "miembros"} onChange={() => setForm({ ...form, audiencia: "miembros" })} />
                  <span>Solo miembros ({datos.totalMiembros})</span>
                </label>
                <label>
                  <input type="radio" checked={form.audiencia === "cursos"} onChange={() => setForm({ ...form, audiencia: "cursos" })} />
                  <span>Quienes empezaron un curso</span>
                </label>
              </div>
              {form.audiencia === "cursos" &&
                (datos.cursos.length === 0 ? (
                  <small style={{ color: "var(--ink-muted)" }}>Todavía no hay cursos.</small>
                ) : (
                  <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
                    {datos.cursos.map((c) => (
                      <label key={c.id} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <input type="checkbox" checked={form.cursos.includes(c.id)} onChange={(e) => setForm({ ...form, cursos: e.target.checked ? [...form.cursos, c.id] : form.cursos.filter((x) => x !== c.id) })} />
                        {c.titulo}
                      </label>
                    ))}
                    <small style={{ color: "var(--ink-muted)" }}>Llega a las personas que ya terminaron al menos una unidad de alguno de los cursos elegidos.</small>
                  </div>
                ))}
            </div>

            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label>¿Cuándo sale?</label>
              <div className={styles.seg}>
                <label>
                  <input type="radio" checked={form.cuando === "ahora"} onChange={() => setForm({ ...form, cuando: "ahora" })} />
                  <span>Enviar ahora</span>
                </label>
                <label>
                  <input type="radio" checked={form.cuando === "programar"} onChange={() => setForm({ ...form, cuando: "programar" })} />
                  <span>Programar</span>
                </label>
              </div>
              {form.cuando === "programar" && (
                <input type="datetime-local" aria-label="Fecha y hora del envío" value={form.fecha} min={aLocal(new Date().toISOString())} onChange={(e) => setForm({ ...form, fecha: e.target.value })} style={{ marginTop: 8 }} />
              )}
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
