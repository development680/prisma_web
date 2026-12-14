"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import styles from "@/styles/admin.module.css";
import { Chip, EmptyState } from "../../SharedUi";
import { useAdminUi } from "../../AdminUiContext";
import { emitirCertificadoParticipante, getParticipantesCurso, reiniciarAvanceParticipante, type DatosParticipantes, type EstadoParticipante, type ParticipanteCurso } from "@/lib/admin/participantes-actions";

const ETIQUETA: Record<EstadoParticipante, string> = { finalizado: "Finalizó", en_curso: "En curso", inactivo: "Inactivo" };
const fecha = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : "—");

function descargarCsv(items: ParticipanteCurso[]) {
  const celda = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const filas = [["Nombre", "Correo", "Miembro", "Unidades hechas", "Unidades", "Avance %", "Estado", "Última actividad"], ...items.map((p) => [p.nombre, p.correo, p.miembro ? "Sí" : "No", p.hechas, p.total, p.pct, ETIQUETA[p.estado], p.ultima ? p.ultima.slice(0, 10) : ""])];
  // El BOM hace que Excel muestre bien las tildes.
  const blob = new Blob(["\ufeff" + filas.map((f) => f.map(celda).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "participantes.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

export function Participantes({ cursoId }: { cursoId: string }) {
  const { confirmDelete, notify } = useAdminUi();
  const [datos, setDatos] = useState<DatosParticipantes | null>(null);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState<EstadoParticipante | "todos">("todos");
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vivo = true;
    getParticipantesCurso(cursoId).then((r) => {
      if (!vivo) return;
      if (r.ok) setDatos(r.datos);
      else setError(r.error);
    });
    return () => {
      vivo = false;
    };
  }, [cursoId, version]);

  const visibles = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return (datos?.items ?? []).filter((p) => (filtro === "todos" || p.estado === filtro) && (!t || p.nombre.toLowerCase().includes(t) || p.correo.toLowerCase().includes(t)));
  }, [datos, filtro, texto]);

  async function reiniciar(p: ParticipanteCurso) {
    const ok = await confirmDelete({ title: "¿Reiniciar el avance?", message: `${p.nombre} volverá a empezar este curso: se borran sus unidades terminadas y sus intentos de cuestionario de este curso. No se puede deshacer.`, confirmLabel: "Sí, reiniciar" });
    if (!ok) return;
    const r = await reiniciarAvanceParticipante(cursoId, p.userId);
    notify(r.ok ? "Avance reiniciado" : (r.error ?? "No se pudo reiniciar"));
    if (r.ok) {
      setAbierto(null);
      setVersion((v) => v + 1);
    }
  }

  async function certificar(p: ParticipanteCurso) {
    const ok = await confirmDelete({ title: "¿Emitir el certificado?", message: `${p.nombre} recibirá su certificado de este curso aunque no haya aprobado todas las actividades. Recibe un aviso en su campanita.`, confirmLabel: "Sí, emitir", peligro: false });
    if (!ok) return;
    const r = await emitirCertificadoParticipante(cursoId, p.userId);
    notify(r.ok ? "Certificado emitido" : (r.error ?? "No se pudo emitir"));
    if (r.ok) setVersion((v) => v + 1);
  }

  if (error) return <EmptyState title="No se pudo leer a los participantes" text={error} />;
  if (!datos) return <p>Cargando participantes…</p>;
  if (datos.totalUnidades === 0) return <EmptyState title="Este curso todavía no tiene unidades publicadas" text="Cuando publiques el curso y alguien empiece a recorrerlo, aparecerá aquí." />;
  if (datos.items.length === 0) return <EmptyState title="Todavía nadie empieza este curso" text="Aquí verás a quienes terminen una unidad o intenten un cuestionario, con su avance." />;

  const cuenta = (e: EstadoParticipante) => datos.items.filter((p) => p.estado === e).length;

  return (
    <div>
      <p className={styles.descPill} style={{ marginBottom: 14 }}>
        En PRISMA cualquier persona con cuenta puede abrir un curso publicado; por eso aquí salen quienes ya empezaron. «Inactivo» es quien no ha terminado el curso y no lo toca hace 14 días o más.
      </p>
      <div className={styles.chips}>
        <Chip active={filtro === "todos"} onClick={() => setFiltro("todos")} count={datos.items.length}>
          Todos
        </Chip>
        {(["en_curso", "finalizado", "inactivo"] as const).map((e) => (
          <Chip key={e} active={filtro === e} onClick={() => setFiltro(e)} count={cuenta(e)}>
            {ETIQUETA[e]}
          </Chip>
        ))}
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "12px 0 16px" }}>
        <input aria-label="Buscar por nombre o correo" placeholder="Buscar por nombre o correo" value={texto} onChange={(e) => setTexto(e.target.value)} style={{ flex: "1 1 260px", minHeight: 46, padding: "0 16px", borderRadius: 14, border: "1px solid var(--hair-2)", background: "var(--surface-1)", color: "var(--ink)", font: "inherit" }} />
        <button type="button" className={`${styles.btn} ${styles.btnG}`} onClick={() => descargarCsv(visibles)} disabled={visibles.length === 0}>
          Descargar CSV
        </button>
      </div>
      {datos.recortado && <p className={styles.pasoAyuda}>Se muestran las primeras {datos.items.length} personas.</p>}

      {visibles.length === 0 ? (
        <EmptyState title="Nadie coincide con ese filtro" text="Prueba con otro estado o borra la búsqueda." />
      ) : (
        <div className={styles.filas}>
          {visibles.map((p) => (
            <Fragment key={p.userId}>
              <div className={styles.fila}>
                <div className={styles.filaCuerpo}>
                  <h3>
                    {p.nombre} <span className={`${styles.badge} ${p.estado === "finalizado" ? styles.badgeOk : p.estado === "inactivo" ? styles.badgeOff : ""}`}>{ETIQUETA[p.estado]}</span>
                    {p.certificado && (
                      <>
                        {" "}
                        <span className={`${styles.badge} ${styles.badgeOk}`}>Con certificado</span>
                      </>
                    )}
                    {p.miembro && (
                      <>
                        {" "}
                        <span className={styles.badge}>Miembro</span>
                      </>
                    )}
                  </h3>
                  <div className={styles.filaMeta}>
                    <span>{p.correo || "Sin correo"}</span>
                    <span>
                      {p.hechas} de {p.total} {p.total === 1 ? "unidad" : "unidades"} · {p.pct}%
                    </span>
                    <span>Última actividad: {fecha(p.ultima)}</span>
                  </div>
                </div>
                <div className={styles.filaAcc}>
                  <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} aria-expanded={abierto === p.userId} onClick={() => setAbierto(abierto === p.userId ? null : p.userId)}>
                    {abierto === p.userId ? "Ocultar avance" : "Ver avance"}
                  </button>
                  {!p.certificado && (
                    <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} onClick={() => certificar(p)}>
                      Emitir certificado
                    </button>
                  )}
                  <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} onClick={() => reiniciar(p)}>
                    Reiniciar avance
                  </button>
                </div>
              </div>
              {abierto === p.userId && (
                <div className={styles.pasoItems} style={{ margin: "-4px 0 10px 12px" }}>
                  {p.unidades.map((u, n) => (
                    <div key={u.id} className={styles.pasoItem}>
                      <div>
                        <b>
                          {u.hecha ? "✓" : "○"} Unidad {n + 1} · {u.titulo}
                        </b>
                        <span style={{ fontSize: "0.82rem", color: "var(--ink-muted)", fontWeight: 700 }}>
                          {u.hecha ? `Terminada el ${fecha(u.hecha)}` : "Sin terminar"}
                          {u.intentos > 0 ? ` · Cuestionario: mejor nota ${u.mejorNota}% (${u.intentos} ${u.intentos === 1 ? "intento" : "intentos"})` : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
