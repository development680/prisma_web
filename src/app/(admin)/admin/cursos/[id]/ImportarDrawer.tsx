"use client";

import { useEffect, useState } from "react";
import adm from "@/styles/admin.module.css";
import styles from "@/styles/editor-curso.module.css";
import { Drawer } from "../../Drawer";
import { listarCursosImportables, traerParaImportar, type CursoImportable } from "@/lib/admin/courses-actions";
import type { PasoDoc, UnidadDoc } from "@/lib/cursos/doc";

type Props = {
  cursoId: string; // el curso al que se trae
  modo: "paso" | "seccion";
  onClose: () => void;
  onListo: (r: { unidades: UnidadDoc[]; pasos: PasoDoc[] }) => void;
  avisar: (m: string) => void;
};

// Copia pasos (o secciones enteras) de otro curso, o del mismo. Es una copia: cambiarla no cambia el original.
export function ImportarDrawer({ cursoId, modo, onClose, onListo, avisar }: Props) {
  const [cursos, setCursos] = useState<CursoImportable[] | null>(null);
  const [origen, setOrigen] = useState("");
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let vivo = true;
    void listarCursosImportables().then((c) => {
      if (!vivo) return;
      setCursos(c);
      setOrigen(c.find((x) => x.id === cursoId)?.id ?? c[0]?.id ?? "");
    });
    return () => {
      vivo = false;
    };
  }, [cursoId]);

  const curso = cursos?.find((c) => c.id === origen);
  const alternar = (id: string) =>
    setElegidos((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  async function importar() {
    if (elegidos.size === 0) return;
    setOcupado(true);
    const ids = [...elegidos];
    const r = await traerParaImportar(origen, cursoId, modo === "paso" ? { pasoIds: ids } : { unidadIds: ids });
    setOcupado(false);
    if (!r.ok) return avisar(r.error);
    onListo({ unidades: r.unidades, pasos: r.pasos });
  }

  return (
    <Drawer
      open
      grande
      eyebrow="Curso"
      title={modo === "paso" ? "Importar pasos" : "Traer secciones de otro curso"}
      onClose={onClose}
      footer={
        <div className={adm.drawerPieDer}>
          <button type="button" className={`${adm.btn} ${adm.btnG}`} onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className={`${adm.btn} ${adm.btnP}`} disabled={ocupado || elegidos.size === 0} onClick={importar}>
            {ocupado ? "Un momento…" : `Importar${elegidos.size ? ` (${elegidos.size})` : ""}`}
          </button>
        </div>
      }
    >
      {cursos === null ? (
        <p>Buscando los cursos…</p>
      ) : cursos.length === 0 ? (
        <p>Todavía no hay otros cursos con contenido para traer.</p>
      ) : (
        <>
          <div className={adm.campo}>
            <label htmlFor="imp-curso">Curso de origen</label>
            <select
              id="imp-curso"
              value={origen}
              onChange={(e) => {
                setOrigen(e.target.value);
                setElegidos(new Set());
              }}
            >
              {cursos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                  {c.id === cursoId ? " (este curso)" : ""}
                </option>
              ))}
            </select>
          </div>
          <p className={styles.ayuda} style={{ marginTop: 10 }}>
            Se copia con todo su contenido y queda al final de {modo === "paso" ? "la sección" : "tu curso"}. Los archivos subidos se comparten con el original. Las actividades no se copian entre cursos.
          </p>
          <div className={styles.lista}>
            {curso?.unidades.map((u) =>
              modo === "seccion" ? (
                <label key={u.id} className={styles.listaPaso} style={{ paddingLeft: 12 }}>
                  <input type="checkbox" checked={elegidos.has(u.id)} onChange={() => alternar(u.id)} />
                  <b>{u.title}</b> <small>{u.pasos.length} {u.pasos.length === 1 ? "paso" : "pasos"}</small>
                </label>
              ) : (
                <div key={u.id} className={styles.listaSec}>
                  <b>{u.title}</b>
                  {u.pasos.length === 0 && <small style={{ color: "var(--ink-muted)" }}>Sin pasos</small>}
                  {u.pasos.map((x) => (
                    <label key={x.id} className={styles.listaPaso}>
                      <input type="checkbox" checked={elegidos.has(x.id)} onChange={() => alternar(x.id)} />
                      {x.title} <small>{x.bloques} {x.bloques === 1 ? "bloque" : "bloques"}</small>
                    </label>
                  ))}
                </div>
              )
            )}
          </div>
        </>
      )}
    </Drawer>
  );
}
