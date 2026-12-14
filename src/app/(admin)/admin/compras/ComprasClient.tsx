"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/admin.module.css";
import { Chip, EmptyState } from "../SharedUi";
import { useAdminUi } from "../AdminUiContext";
import { resolverCompra, type CompraAdmin, type EstadoCompra } from "@/lib/admin/compras-actions";
import { MODALIDADES } from "@/lib/filantropia";
import { esPlan } from "@/lib/membresia";

type Filtro = "todas" | "pending" | "approved" | "rechazada";

const ESTADO_TEXTO: Record<EstadoCompra, string> = { pending: "Pendiente", approved: "Aprobada", declined: "Rechazada", error: "Con error" };

const dinero = (c: CompraAdmin) => `${c.moneda === "COP" ? "COP " : "US$"}${c.monto.toLocaleString("es-CO", { maximumFractionDigits: 2 })}`;
const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });

function concepto(c: CompraAdmin) {
  if (c.tipo === "book") return `E-book: ${c.libro ?? "libro"}`;
  return `Membresía · ${esPlan(c.plan) ? MODALIDADES[c.plan].nombre : "Acompañamiento PRISMA"}`;
}

function csvEscape(v: string) {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function ComprasClient({ inicial }: { inicial: CompraAdmin[] }) {
  const router = useRouter();
  const { notify, confirmDelete } = useAdminUi();
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [texto, setTexto] = useState("");
  const [trabajando, empezar] = useTransition();

  const cuenta = useMemo(
    () => ({
      todas: inicial.length,
      pending: inicial.filter((c) => c.estado === "pending").length,
      approved: inicial.filter((c) => c.estado === "approved").length,
      rechazada: inicial.filter((c) => c.estado === "declined" || c.estado === "error").length,
    }),
    [inicial]
  );

  const visibles = useMemo(
    () =>
      inicial.filter((c) => {
        const okEstado = filtro === "todas" ? true : filtro === "rechazada" ? c.estado === "declined" || c.estado === "error" : c.estado === filtro;
        const okTexto = texto.trim() ? `${c.persona} ${c.correo} ${concepto(c)} ${c.referencia ?? ""}`.toLowerCase().includes(texto.toLowerCase()) : true;
        return okEstado && okTexto;
      }),
    [inicial, filtro, texto]
  );

  // Lo aprobado hoy en dólares y en pesos, sin mezclar monedas.
  const recaudo = useMemo(() => {
    const suma = (m: string) => inicial.filter((c) => c.estado === "approved" && c.moneda === m).reduce((a, c) => a + c.monto, 0);
    return { usd: suma("USD"), cop: suma("COP") };
  }, [inicial]);

  async function resolver(c: CompraAdmin, accion: "aprobar" | "rechazar") {
    const ok = await confirmDelete({
      title: accion === "aprobar" ? "¿Aprobar este pago?" : "¿Rechazar este pago?",
      message:
        accion === "aprobar"
          ? `${c.persona || c.correo}: ${concepto(c)} por ${dinero(c)}. Solo apruébalo si ya verificaste que el dinero llegó. Se le dará el acceso de inmediato.`
          : `${c.persona || c.correo}: ${concepto(c)} por ${dinero(c)}. Quedará como rechazado y no se activará nada.`,
      confirmLabel: accion === "aprobar" ? "Sí, aprobar" : "Sí, rechazar",
      peligro: accion === "rechazar",
    });
    if (!ok) return;
    empezar(async () => {
      const r = await resolverCompra(c.id, accion);
      notify(r.ok ? (accion === "aprobar" ? "Pago aprobado y acceso activado" : "Pago rechazado") : (r.error ?? "No se pudo completar"));
      if (r.ok) router.refresh();
    });
  }

  function exportarCsv() {
    const filas = [
      ["Fecha", "Persona", "Correo", "Concepto", "Medio", "Monto", "Moneda", "Estado", "Referencia"],
      ...visibles.map((c) => [fecha(c.creada), c.persona, c.correo, concepto(c), c.medio === "paypal" ? "PayPal" : "Wompi", String(c.monto), c.moneda, ESTADO_TEXTO[c.estado], c.referencia ?? ""]),
    ];
    const csv = filas.map((f) => f.map(csvEscape).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "compras-prisma.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className={styles.cab}>
        <div>
          <div className={styles.eyebrow}>Personas</div>
          <h1>Compras</h1>
          <p>
            Contribuciones de membresía y e-books. Aprobado: US${recaudo.usd.toLocaleString("es-CO", { maximumFractionDigits: 2 })} · COP {recaudo.cop.toLocaleString("es-CO", { maximumFractionDigits: 0 })}.
          </p>
        </div>
        <div className={styles.cabAcc}>
          <button type="button" className={`${styles.btn} ${styles.btnG}`} onClick={exportarCsv}>
            Exportar CSV
          </button>
        </div>
      </div>

      <div className={styles.barraHerr}>
        <div className={styles.campoBuscar}>
          <svg className={styles.ico} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4-4" />
          </svg>
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar por persona, correo o referencia…" />
        </div>
        <div className={styles.chips}>
          <Chip active={filtro === "todas"} onClick={() => setFiltro("todas")} count={cuenta.todas}>
            Todas
          </Chip>
          <Chip active={filtro === "pending"} onClick={() => setFiltro("pending")} count={cuenta.pending}>
            Pendientes
          </Chip>
          <Chip active={filtro === "approved"} onClick={() => setFiltro("approved")} count={cuenta.approved}>
            Aprobadas
          </Chip>
          <Chip active={filtro === "rechazada"} onClick={() => setFiltro("rechazada")} count={cuenta.rechazada}>
            Rechazadas
          </Chip>
        </div>
      </div>

      {visibles.length === 0 ? (
        <EmptyState title="Sin compras" text={inicial.length === 0 ? "Cuando alguien contribuya o compre un e-book, aparecerá aquí." : "Prueba con otro filtro o búsqueda."} />
      ) : (
        <div className={styles.tablaWrap}>
          <table className={styles.tabla}>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Persona</th>
                <th>Concepto</th>
                <th>Medio</th>
                <th>Monto</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((c) => (
                <tr key={c.id}>
                  <td>{fecha(c.creada)}</td>
                  <td>
                    {c.persona}
                    <div style={{ color: "var(--ink-muted)", fontSize: ".85rem" }}>{c.correo}</div>
                  </td>
                  <td>{concepto(c)}</td>
                  <td>
                    {c.medio === "paypal" ? "PayPal" : "Wompi"}
                    {c.referencia?.startsWith("manual:") && <div style={{ color: "var(--ink-muted)", fontSize: ".85rem" }}>Aprobada a mano</div>}
                  </td>
                  <td>{dinero(c)}</td>
                  <td>
                    <span className={`${styles.badge} ${c.estado === "approved" ? styles.badgeOk : c.estado === "pending" ? styles.badgeAviso : ""}`} style={c.estado === "declined" || c.estado === "error" ? { background: "rgba(255,138,116,.16)", color: "var(--coral)" } : undefined}>
                      {ESTADO_TEXTO[c.estado]}
                    </span>
                  </td>
                  <td>
                    {c.estado === "pending" ? (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button type="button" className={`${styles.btn} ${styles.btnP}`} disabled={trabajando} onClick={() => resolver(c, "aprobar")}>
                          Aprobar
                        </button>
                        <button type="button" className={`${styles.btn} ${styles.btnG}`} disabled={trabajando} onClick={() => resolver(c, "rechazar")}>
                          Rechazar
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: "var(--ink-muted)" }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
