"use client";

import { useEffect, useRef, useState } from "react";
import styles from "@/styles/editor-curso.module.css";
import { cuentaBloques, tipoDePaso } from "@/lib/cursos/bloques";
import { totalPasos, type CursoDoc, type PasoDoc, type UnidadDoc } from "@/lib/cursos/doc";
import { Ico, VISUAL_PASO } from "./iconos";

type Props = {
  doc: CursoDoc;
  guardado: CursoDoc; // lo último guardado: sirve para marcar los pasos con cambios
  selPaso: string | null;
  cerradas: Set<string>;
  filtro: string;
  onFiltro: (f: string) => void;
  onSelect: (unidadId: string, pasoId: string) => void;
  onToggle: (unidadId: string) => void;
  onToggleTodas: (cerrar: boolean) => void;
  onAddSeccion: () => string; // devuelve el id de la sección nueva (para renombrarla enseguida)
  onRenombrar: (unidadId: string, titulo: string) => void;
  onDetalles: (u: UnidadDoc) => void;
  onMoverSeccion: (i: number, delta: -1 | 1) => void;
  onDuplicarSeccion: (i: number) => void;
  onQuitarSeccion: (u: UnidadDoc) => void;
  onAddPaso: (unidadId: string) => void;
  onMoverPaso: (unidadId: string, i: number, delta: -1 | 1) => void;
  onDuplicarPaso: (unidadId: string, p: PasoDoc) => void;
  onQuitarPaso: (unidadId: string, p: PasoDoc) => void;
  onImportarPaso: (unidadId: string) => void;
  onTraerSecciones: () => void;
};

function Boton({ k, titulo, onClick, disabled, peligro }: { k: string; titulo: string; onClick: () => void; disabled?: boolean; peligro?: boolean }) {
  return (
    <button
      type="button"
      className={`${styles.iconBtn} ${peligro ? styles.iconBtnPeligro : ""}`}
      aria-label={titulo}
      title={titulo}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Ico k={k} />
    </button>
  );
}

// Título de la sección: al tocarlo se convierte en un campo para renombrarla (Enter guarda, Esc cancela).
function TituloEditable({ u, editando, onEditar, onGuardar }: { u: UnidadDoc; editando: boolean; onEditar: () => void; onGuardar: (t: string | null) => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editando) {
      entrada.current?.focus();
      entrada.current?.select();
    }
  }, [editando]);
  if (!editando)
    return (
      <button type="button" className={styles.seccTit} title={u.title} onClick={onEditar}>
        {u.title}
      </button>
    );
  return (
    <input
      ref={entrada}
      className={styles.seccTitInput}
      defaultValue={u.title}
      maxLength={300}
      aria-label="Nombre de la sección"
      onKeyDown={(e) => {
        if (e.key === "Enter") onGuardar(e.currentTarget.value);
        if (e.key === "Escape") onGuardar(null);
      }}
      onBlur={(e) => onGuardar(e.currentTarget.value)}
    />
  );
}

// La estructura del curso: secciones y, dentro de cada una, sus pasos. Se elige un paso para editarlo a la derecha.
export function Arbol(p: Props) {
  const [editando, setEditando] = useState<string | null>(null);
  const secciones = p.doc.unidades.length;
  const pasos = totalPasos(p.doc);
  const f = p.filtro.trim().toLowerCase();

  // Un paso tiene cambios sin guardar si no existe en lo guardado o si es distinto.
  const guardadosPorId = new Map(p.guardado.unidades.flatMap((u) => u.pasos.map((x) => [x.id, JSON.stringify(x)] as const)));
  const conCambios = (x: PasoDoc) => guardadosPorId.get(x.id) !== JSON.stringify(x);

  function agregarSeccion() {
    setEditando(p.onAddSeccion());
  }

  return (
    <aside className={`${styles.tarjeta} ${styles.estr}`} aria-label="Estructura del curso">
      <div className={styles.estrCab}>
        <div className={styles.estrFila}>
          <h2>Estructura del curso</h2>
          <button type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={agregarSeccion}>
            <Ico k="mas" size={16} />
            Sección
          </button>
        </div>
        <div className={styles.estrMeta}>
          <span>
            {secciones} {secciones === 1 ? "sección" : "secciones"} · {pasos} {pasos === 1 ? "paso" : "pasos"}
          </span>
          <span>·</span>
          <button type="button" onClick={() => p.onToggleTodas(false)}>
            Desplegar todo
          </button>
          <button type="button" onClick={() => p.onToggleTodas(true)}>
            Ocultar todo
          </button>
        </div>
        <label className={styles.buscarEstr}>
          <Ico k="buscar" size={16} />
          <input type="search" value={p.filtro} placeholder="Buscar pasos…" aria-label="Buscar pasos del curso" onChange={(e) => p.onFiltro(e.target.value)} />
        </label>
      </div>

      <div className={styles.estrLista}>
        {p.doc.unidades.map((u, si) => {
          const visibles = u.pasos.map((x, pi) => ({ x, pi })).filter(({ x }) => !f || x.title.toLowerCase().includes(f) || u.title.toLowerCase().includes(f));
          if (f && visibles.length === 0) return null;
          const cerrada = p.cerradas.has(u.id) && !f;
          return (
            <div key={u.id} className={`${styles.secc} ${cerrada ? styles.seccCerrada : ""}`}>
              <div className={styles.seccCab}>
                <button type="button" className={styles.seccTog} aria-label={cerrada ? "Desplegar sección" : "Ocultar sección"} aria-expanded={!cerrada} onClick={() => p.onToggle(u.id)}>
                  <Ico k="chevron" />
                </button>
                <span className={styles.seccNum}>{si + 1}</span>
                <TituloEditable
                  u={u}
                  editando={editando === u.id}
                  onEditar={() => setEditando(u.id)}
                  onGuardar={(t) => {
                    if (t !== null && t.trim()) p.onRenombrar(u.id, t.trim());
                    setEditando(null);
                  }}
                />
                <span className={styles.accHover}>
                  <Boton k="lapiz" titulo="Renombrar sección" onClick={() => setEditando(u.id)} />
                  <Boton k="info" titulo="Descripción y duración" onClick={() => p.onDetalles(u)} />
                  <Boton k="subir" titulo="Subir sección" disabled={si === 0} onClick={() => p.onMoverSeccion(si, -1)} />
                  <Boton k="bajar" titulo="Bajar sección" disabled={si === secciones - 1} onClick={() => p.onMoverSeccion(si, 1)} />
                  <Boton k="copiar" titulo="Duplicar sección" onClick={() => p.onDuplicarSeccion(si)} />
                  <Boton k="borrar" titulo="Eliminar sección" peligro onClick={() => p.onQuitarSeccion(u)} />
                </span>
              </div>

              <div className={styles.seccPasos}>
                {visibles.map(({ x, pi }) => {
                  const tipo = tipoDePaso(x);
                  const v = VISUAL_PASO[tipo];
                  const activo = p.selPaso === x.id;
                  return (
                    <div
                      key={x.id}
                      className={`${styles.paso} ${activo ? styles.pasoOn : ""}`}
                      style={{ ["--c" as string]: v.color }}
                      role="button"
                      tabIndex={0}
                      aria-current={activo}
                      onClick={() => p.onSelect(u.id, x.id)}
                      onKeyDown={(e) => {
                        if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
                          e.preventDefault();
                          p.onSelect(u.id, x.id);
                        }
                      }}
                    >
                      <span className={styles.pasoIco}>
                        <Ico k={v.icono} size={17} />
                      </span>
                      <span className={styles.pasoTxt}>
                        <b title={x.title}>{x.title.trim() || "Paso sin nombre"}</b>
                        <small>
                          {tipo} · {cuentaBloques(x.bloques.length)}
                        </small>
                      </span>
                      {conCambios(x) && <span className={styles.pasoSucio} title="Sin guardar" />}
                      <span className={styles.accHover}>
                        <Boton k="subir" titulo="Subir paso" disabled={pi === 0} onClick={() => p.onMoverPaso(u.id, pi, -1)} />
                        <Boton k="bajar" titulo="Bajar paso" disabled={pi === u.pasos.length - 1} onClick={() => p.onMoverPaso(u.id, pi, 1)} />
                        <Boton k="copiar" titulo="Duplicar paso" onClick={() => p.onDuplicarPaso(u.id, x)} />
                        <Boton k="borrar" titulo="Eliminar paso" peligro onClick={() => p.onQuitarPaso(u.id, x)} />
                      </span>
                    </div>
                  );
                })}
                {visibles.length === 0 && <div className={styles.vacioMini}>Esta sección aún no tiene pasos.</div>}
                <div className={styles.seccMas}>
                  <button type="button" className={`${styles.btn} ${styles.btnSm} ${styles.btnGhost}`} onClick={() => p.onAddPaso(u.id)}>
                    <Ico k="mas" size={16} />
                    Agregar paso
                  </button>
                  <button type="button" className={`${styles.btn} ${styles.btnSm} ${styles.btnGhost}`} onClick={() => p.onImportarPaso(u.id)}>
                    <Ico k="importar" size={16} />
                    Importar paso
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {secciones === 0 && <div className={styles.vacioMini}>Crea la primera sección para empezar.</div>}
        {secciones > 0 && f && p.doc.unidades.every((u) => !u.title.toLowerCase().includes(f) && u.pasos.every((x) => !x.title.toLowerCase().includes(f))) && <div className={styles.vacioMini}>Nada coincide con tu búsqueda.</div>}
      </div>

      <div className={styles.estrPie}>
        <button type="button" className={`${styles.btn} ${styles.btnSm} ${styles.btnGhost}`} style={{ width: "100%", justifyContent: "flex-start" }} onClick={p.onTraerSecciones}>
          <Ico k="importar" size={16} />
          Traer secciones de otro curso
        </button>
      </div>
    </aside>
  );
}
