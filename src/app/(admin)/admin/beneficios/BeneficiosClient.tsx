"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/admin.module.css";
import { EmptyState } from "../SharedUi";
import { useAdminUi } from "../AdminUiContext";
import { actualizarSolicitud, type SolicitudAdmin } from "@/lib/admin/beneficios-actions";
import { BENEFICIO_POR_TIPO, ESTADO_TEXTO, type EstadoSolicitud } from "@/lib/beneficios";
import { MODALIDADES } from "@/lib/filantropia";
import type { PlanId } from "@/lib/membresia";

const ESTADOS = Object.keys(ESTADO_TEXTO) as EstadoSolicitud[];

function Fila({ s }: { s: SolicitudAdmin }) {
  const router = useRouter();
  const { notify } = useAdminUi();
  const [estado, setEstado] = useState<EstadoSolicitud>(s.estado);
  const [respuesta, setRespuesta] = useState(s.respuesta ?? "");
  const [pendiente, empezar] = useTransition();
  const cambios = estado !== s.estado || respuesta.trim() !== (s.respuesta ?? "");
  const modalidad = s.plan && s.plan in MODALIDADES ? MODALIDADES[s.plan as PlanId].nombre : "—";

  return (
    <tr>
      <td>
        <b>{BENEFICIO_POR_TIPO[s.tipo].titulo}</b>
        <div style={{ color: "var(--ink-muted)", fontSize: ".85rem" }}>{new Date(s.creada).toLocaleDateString("es-CO")}</div>
      </td>
      <td>
        {s.persona}
        <div style={{ color: "var(--ink-muted)", fontSize: ".85rem" }}>{s.correo}</div>
        <div style={{ color: "var(--ink-muted)", fontSize: ".85rem" }}>{modalidad}</div>
      </td>
      <td style={{ maxWidth: 340 }}>
        <b>{s.nombre}</b>
        <div style={{ whiteSpace: "pre-wrap", fontSize: ".9rem" }}>{s.detalle}</div>
        {s.contacto && <div style={{ color: "var(--ink-muted)", fontSize: ".85rem" }}>Contacto: {s.contacto}</div>}
      </td>
      <td style={{ minWidth: 220 }}>
        <select value={estado} onChange={(e) => setEstado(e.target.value as EstadoSolicitud)} aria-label="Estado" style={{ width: "100%", marginBottom: 8 }}>
          {ESTADOS.map((e) => (
            <option key={e} value={e}>
              {ESTADO_TEXTO[e]}
            </option>
          ))}
        </select>
        <input value={respuesta} onChange={(e) => setRespuesta(e.target.value)} placeholder="Respuesta o código de descuento" maxLength={2000} aria-label="Respuesta" style={{ width: "100%", marginBottom: 8 }} />
        <button
          type="button"
          disabled={!cambios || pendiente}
          onClick={() =>
            empezar(async () => {
              const r = await actualizarSolicitud(s.id, estado, respuesta);
              notify(r.ok ? "Solicitud actualizada" : "No se pudo guardar");
              if (r.ok) router.refresh();
            })
          }
        >
          {pendiente ? "Guardando…" : "Guardar"}
        </button>
      </td>
    </tr>
  );
}

export function BeneficiosClient({ inicial }: { inicial: SolicitudAdmin[] }) {
  const [filtro, setFiltro] = useState<EstadoSolicitud | "todas">("pendiente");
  const visibles = filtro === "todas" ? inicial : inicial.filter((s) => s.estado === filtro);

  return (
    <div>
      <h1>Beneficios de los miembros</h1>
      <p style={{ color: "var(--ink-muted)" }}>Solicitudes de descuentos, postulaciones, CVLAC y Banco de Expertos. Al cambiar el estado, la persona lo ve en «Mis beneficios».</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "16px 0" }}>
        {(["pendiente", "en_revision", "aprobada", "rechazada", "todas"] as const).map((f) => (
          <button key={f} type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)} style={{ fontWeight: filtro === f ? 800 : 500 }}>
            {f === "todas" ? "Todas" : ESTADO_TEXTO[f]} ({f === "todas" ? inicial.length : inicial.filter((s) => s.estado === f).length})
          </button>
        ))}
      </div>
      {visibles.length === 0 ? (
        <EmptyState title="Sin solicitudes" text="Cuando un miembro pida un beneficio, aparecerá aquí." />
      ) : (
        <div className={styles.tablaWrap}>
          <table className={styles.tabla}>
            <thead>
              <tr>
                <th>Beneficio</th>
                <th>Persona</th>
                <th>Solicitud</th>
                <th>Gestión</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((s) => (
                <Fila key={s.id} s={s} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
