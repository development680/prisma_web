"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/admin.module.css";
import { createClient } from "@/lib/supabase/client";
import { Drawer } from "../Drawer";
import { Chip, EditButton, DeleteButton, EmptyState, PlusIcon } from "../SharedUi";
import { useAdminUi } from "../AdminUiContext";
import { direccionPortadaRecurso, eliminarRecurso, guardarRecurso, prepararSubidaRecurso, publicarRecurso } from "@/lib/admin/biblioteca-actions";
import { MAX_ARCHIVO_MB, nombreFormato, tamanoLegible, type RecursoAdmin } from "@/lib/biblioteca-tipos";

type Form = {
  id?: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  archivoPath: string;
  archivoNombre: string;
  archivoBytes: number;
  portadaUrl: string;
  soloMiembros: boolean;
  position: string;
};

const vacio = (categoria: string): Form => ({ titulo: "", descripcion: "", categoria, archivoPath: "", archivoNombre: "", archivoBytes: 0, portadaUrl: "", soloMiembros: false, position: "" });

function IcoDoc() {
  return (
    <svg className={styles.ico} width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3h8l5 5v13H6z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </svg>
  );
}

export function RecursosClient({ items, falta, error }: { items: RecursoAdmin[]; falta: boolean; error?: string }) {
  const router = useRouter();
  const { confirmDelete, notify } = useAdminUi();
  const [categoria, setCategoria] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState<"archivo" | "portada" | null>(null);
  const archivoRef = useRef<HTMLInputElement>(null);
  const portadaRef = useRef<HTMLInputElement>(null);

  const categorias = useMemo(() => [...new Set(items.map((i) => i.categoria))].sort((a, b) => a.localeCompare(b, "es")), [items]);
  const visibles = useMemo(() => items.filter((i) => !categoria || i.categoria === categoria), [items, categoria]);

  function abrirEditar(i: RecursoAdmin) {
    setForm({ id: i.id, titulo: i.titulo, descripcion: i.descripcion, categoria: i.categoria, archivoPath: i.archivoPath, archivoNombre: i.archivoNombre, archivoBytes: i.bytes ?? 0, portadaUrl: i.portada ?? "", soloMiembros: i.soloMiembros, position: String(i.position) });
  }

  async function guardar(publicar: "1" | "0" | "") {
    if (!form) return;
    setGuardando(true);
    const fd = new FormData();
    if (form.id) fd.set("id", form.id);
    fd.set("titulo", form.titulo);
    fd.set("descripcion", form.descripcion);
    fd.set("categoria", form.categoria);
    fd.set("archivo_path", form.archivoPath);
    fd.set("archivo_nombre", form.archivoNombre);
    fd.set("archivo_bytes", String(form.archivoBytes));
    fd.set("portada_url", form.portadaUrl);
    fd.set("solo_miembros", form.soloMiembros ? "1" : "0");
    fd.set("position", form.position);
    fd.set("publicar", publicar);
    const r = await guardarRecurso(fd);
    setGuardando(false);
    if (!r.ok) return notify(r.error);
    setForm(null);
    notify(publicar === "1" ? "Guardado y publicado" : form.id ? "Cambios guardados" : "Guardado como borrador: aún no lo ve nadie");
    router.refresh();
  }

  async function alternar(i: RecursoAdmin) {
    const r = await publicarRecurso(i.id, !i.published);
    notify(r.ok ? (i.published ? "Ocultado: ya no se ve" : "Publicado: ya se ve en PRISMA") : (r.error ?? "No se pudo cambiar"));
    router.refresh();
  }

  async function eliminar(i: RecursoAdmin) {
    const ok = await confirmDelete({ title: "¿Eliminar este recurso?", message: `Vas a eliminar "${i.titulo}" y su archivo. Esto no se puede deshacer.` });
    if (!ok) return;
    const r = await eliminarRecurso(i.id);
    notify(r.ok ? "Recurso eliminado" : (r.error ?? "No se pudo eliminar"));
    router.refresh();
  }

  async function subir(destino: "archivo" | "portada", file: File, input: HTMLInputElement | null) {
    setSubiendo(destino);
    try {
      const prep = await prepararSubidaRecurso(destino, file.name, file.size);
      if (!prep.ok) return notify(prep.error);
      const bucket = destino === "archivo" ? "recursos" : "cursos";
      const { error: errSubida } = await createClient().storage.from(bucket).uploadToSignedUrl(prep.path, prep.token, file, { contentType: prep.mime });
      if (errSubida) return notify("No se pudo subir el archivo. Inténtalo de nuevo.");
      if (destino === "archivo") {
        setForm((f) => (f ? { ...f, archivoPath: prep.path, archivoNombre: file.name, archivoBytes: file.size, titulo: f.titulo || file.name.replace(/\.[a-z0-9]+$/i, "") } : f));
      } else {
        const dir = await direccionPortadaRecurso(prep.path);
        if (!dir.ok) return notify(dir.error);
        setForm((f) => (f ? { ...f, portadaUrl: dir.url } : f));
        notify("Imagen cargada. Pulsa «Guardar» para conservar el cambio.");
      }
    } catch {
      notify("No se pudo subir el archivo. Inténtalo de nuevo.");
    } finally {
      setSubiendo(null);
      if (input) input.value = "";
    }
  }

  return (
    <div>
      <div className={styles.cab}>
        <div>
          <div className={styles.eyebrow}>Formación</div>
          <h1>Recursos</h1>
          <p>Guías y plantillas descargables de la sección Recursos de PRISMA. Cada recurso nace como borrador: solo se ve cuando lo publicas.</p>
        </div>
        <div className={styles.cabAcc}>
          <button type="button" className={`${styles.btn} ${styles.btnP}`} onClick={() => setForm(vacio(categoria ?? "General"))} disabled={falta}>
            <PlusIcon />
            Nuevo recurso
          </button>
        </div>
      </div>

      {falta ? (
        <EmptyState title="Falta un paso en la base de datos" text="Esta pantalla necesita la migración 33 (archivo supabase/migraciones/33-recursos-recordatorios.sql). Pégala en el editor SQL de Supabase, ejecútala y recarga esta página." />
      ) : error ? (
        <EmptyState title="No se pudo leer los recursos" text={error} />
      ) : (
        <>
          {categorias.length > 1 && (
            <div className={styles.chips}>
              <Chip active={categoria === null} onClick={() => setCategoria(null)} count={items.length}>
                Todos
              </Chip>
              {categorias.map((c) => (
                <Chip key={c} active={categoria === c} onClick={() => setCategoria(c)} count={items.filter((i) => i.categoria === c).length}>
                  {c}
                </Chip>
              ))}
            </div>
          )}

          {visibles.length === 0 ? (
            <EmptyState title="Todavía no hay recursos" text="Sube tu primera guía o plantilla: PDF, Word, Excel o texto, hasta 50 MB." actionLabel="Nuevo recurso" onAction={() => setForm(vacio(categoria ?? "General"))} />
          ) : (
            <div className={styles.filas}>
              {visibles.map((i) => (
                <div key={i.id} className={styles.fila}>
                  <span className={styles.filaV}>
                    {i.portada ? (
                      // eslint-disable-next-line @next/next/no-img-element -- portada subida desde el panel
                      <img src={i.portada} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }} />
                    ) : (
                      <IcoDoc />
                    )}
                  </span>
                  <div className={styles.filaCuerpo}>
                    <h3>
                      {i.titulo} <span className={`${styles.badge} ${i.published ? styles.badgeOk : styles.badgeOff}`}>{i.published ? "Publicado" : "Borrador"}</span>
                      {i.soloMiembros && (
                        <>
                          {" "}
                          <span className={styles.badge} style={{ background: "var(--accent-soft)", color: "var(--accent-text)" }}>
                            Solo miembros
                          </span>
                        </>
                      )}
                    </h3>
                    {i.descripcion && <p>{i.descripcion}</p>}
                    <div className={styles.filaMeta}>
                      <span>{i.categoria}</span>
                      <span>{nombreFormato(i.formato)}</span>
                      {i.bytes ? <span>{tamanoLegible(i.bytes)}</span> : null}
                      <span>Orden {i.position}</span>
                    </div>
                  </div>
                  <div className={styles.filaAcc}>
                    <a className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} href={`/api/recursos/${i.id}/descargar`} target="_blank" rel="noopener noreferrer">
                      Ver archivo
                    </a>
                    <button type="button" className={`${styles.btn} ${i.published ? styles.btnG : styles.btnP} ${styles.btnMini}`} onClick={() => alternar(i)}>
                      {i.published ? "Ocultar" : "Publicar"}
                    </button>
                    <EditButton onClick={() => abrirEditar(i)} />
                    <DeleteButton onClick={() => eliminar(i)} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Drawer
        open={!!form}
        grande
        eyebrow={form?.id ? "Editar" : "Nuevo"}
        title={form?.id ? "Datos del recurso" : "Nuevo recurso"}
        onClose={() => setForm(null)}
        footer={
          <>
            {form?.id ? (
              <button type="button" disabled={guardando || subiendo !== null} className={`${styles.btn} ${styles.btnP}`} onClick={() => guardar("")}>
                {guardando ? "Guardando…" : "Guardar cambios"}
              </button>
            ) : (
              <>
                <button type="button" disabled={guardando || subiendo !== null} className={`${styles.btn} ${styles.btnP}`} onClick={() => guardar("0")}>
                  {guardando ? "Guardando…" : "Guardar como borrador"}
                </button>
                <button type="button" disabled={guardando || subiendo !== null} className={`${styles.btn} ${styles.btnG}`} onClick={() => guardar("1")}>
                  Guardar y publicar
                </button>
              </>
            )}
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
              guardar("");
            }}
            className={styles.form}
          >
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label>Archivo</label>
              <div className={styles.pdfCaja}>
                <input ref={archivoRef} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt" hidden onChange={(e) => e.target.files?.[0] && subir("archivo", e.target.files[0], e.target)} />
                <div>
                  <button type="button" className={`${styles.btn} ${styles.btnP} ${styles.btnMini}`} disabled={subiendo !== null} onClick={() => archivoRef.current?.click()}>
                    {subiendo === "archivo" ? "Subiendo…" : form.archivoPath ? "Cambiar archivo" : "Subir archivo desde mi computador"}
                  </button>
                </div>
                <small>
                  {form.archivoPath
                    ? `✓ ${form.archivoNombre || "Archivo cargado"}${form.archivoBytes ? ` (${tamanoLegible(form.archivoBytes)})` : ""}. Sube otro si quieres cambiarlo.`
                    : `PDF, Word, Excel (o CSV) o texto, hasta ${MAX_ARCHIVO_MB} MB. Las personas lo descargan; no se muestra dentro de la página.`}
                </small>
              </div>
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="rc-titulo">Título</label>
              <input id="rc-titulo" required maxLength={200} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ej: Plantilla para organizar tus medicamentos" />
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="rc-desc">Descripción</label>
              <textarea id="rc-desc" maxLength={2000} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Una o dos frases sobre para qué sirve." />
            </div>
            <div className={styles.campo}>
              <label htmlFor="rc-cat">Tema</label>
              <input id="rc-cat" list="rc-cats" maxLength={60} value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} placeholder="Ej: Organízate" />
              <datalist id="rc-cats">
                {categorias.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className={styles.campo}>
              <label htmlFor="rc-orden">Orden en la lista</label>
              <input id="rc-orden" type="number" min={1} max={9999} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="Vacío = al final" />
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label>¿Quién puede descargarlo?</label>
              <div className={styles.seg}>
                <label>
                  <input type="radio" checked={!form.soloMiembros} onChange={() => setForm({ ...form, soloMiembros: false })} />
                  <span>Cualquier persona con cuenta</span>
                </label>
                <label>
                  <input type="radio" checked={form.soloMiembros} onChange={() => setForm({ ...form, soloMiembros: true })} />
                  <span>Solo miembros</span>
                </label>
              </div>
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label>Imagen de portada (opcional)</label>
              <div className={styles.pdfCaja}>
                <input ref={portadaRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => e.target.files?.[0] && subir("portada", e.target.files[0], e.target)} />
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <button type="button" className={`${styles.btn} ${styles.btnP} ${styles.btnMini}`} disabled={subiendo !== null} onClick={() => portadaRef.current?.click()}>
                    {subiendo === "portada" ? "Subiendo…" : form.portadaUrl ? "Cambiar imagen" : "Subir imagen"}
                  </button>
                  {form.portadaUrl && (
                    <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} onClick={() => setForm({ ...form, portadaUrl: "" })}>
                      Quitar
                    </button>
                  )}
                </div>
                <small>JPG, PNG o WEBP, hasta 5 MB. Si no subes una, se muestra un diseño de PRISMA con el formato del archivo.</small>
                {form.portadaUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- vista previa de la portada
                  <img src={form.portadaUrl} alt="Vista previa" style={{ width: "100%", maxWidth: 240, aspectRatio: "3 / 4", objectFit: "cover", borderRadius: 12 }} />
                )}
              </div>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
