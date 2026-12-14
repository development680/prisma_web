"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import adm from "@/styles/admin.module.css";
import styles from "@/styles/editor-curso.module.css";
import { Drawer } from "../../Drawer";
import { useAdminUi } from "../../AdminUiContext";
import { createClient } from "@/lib/supabase/client";
import { guardarBorrador, publicarCambios, despublicarCurso, descartarBorrador, prepararSubidaCurso, direccionArchivoCurso, type EditorCurso } from "@/lib/admin/courses-actions";
import { getActividadesAdmin } from "@/lib/admin/actividades-actions";
import { BLOQUES_INFO, nombreBloque, MAX_BLOQUES_POR_PASO, MAX_PASOS_POR_SECCION, PLANTILLAS, bloqueNuevo, cuentaBloques, pasoNuevo, tipoDePaso, type BloqueDoc, type PasoDoc, type TipoBloque } from "@/lib/cursos/bloques";
import { copiaDeBloque, copiaDePaso, copiaDeUnidad, docsIguales, mover, resumenCambios, type CursoDoc, type UnidadDoc } from "@/lib/cursos/doc";
import { REGLAS_SUBIDA, tipoDeArchivo, type DestinoArchivo } from "@/lib/cursos/subidas";
import { Participantes } from "./Participantes";
import { ActividadesEditor } from "./ActividadesEditor";
import { Arbol } from "./Arbol";
import { BloqueEditor, type ActividadLista, type SubirArchivo } from "./BloqueEditor";
import { ImportarDrawer } from "./ImportarDrawer";
import { COLOR_BLOQUE, Ico } from "./iconos";

type FormCurso = { title: string; description: string; topic: string };
type FormUnidad = { id?: string; title: string; description: string; durationMinutes: string };
type Seleccion = { unidadId: string; pasoId: string } | null;

const nuevoId = () => crypto.randomUUID();

export function CursoDetalleClient({ editor }: { editor: EditorCurso }) {
  const router = useRouter();
  const { confirmDelete, notify, runDeferred } = useAdminUi();

  // El curso que se edita es un borrador: todo cambia aquí, en la pantalla. «Guardar cambios» lo guarda y
  // «Publicar» lo manda a lo que ven las personas.
  const inicial = editor.draft ?? editor.live;
  const [doc, setDoc] = useState<CursoDoc>(inicial);
  const [guardado, setGuardado] = useState<CursoDoc>(inicial);
  const [vivo, setVivo] = useState<CursoDoc>(editor.live);
  const [publicado, setPublicado] = useState(editor.published);
  const sucio = !docsIguales(doc, guardado);
  const sinPublicar = !publicado || !docsIguales(guardado, vivo);
  const cambios = resumenCambios(guardado, doc);

  const [pestana, setPestana] = useState<"contenido" | "actividades" | "participantes">("contenido");
  const [sel, setSel] = useState<Seleccion>(() => {
    const u = inicial.unidades.find((x) => x.pasos.length > 0);
    return u ? { unidadId: u.id, pasoId: u.pasos[0].id } : null;
  });
  const [cerradas, setCerradas] = useState<Set<string>>(new Set());
  const [filtro, setFiltro] = useState("");
  const [cursoForm, setCursoForm] = useState<FormCurso | null>(null);
  const [unidadForm, setUnidadForm] = useState<FormUnidad | null>(null);
  const [importar, setImportar] = useState<{ modo: "paso" | "seccion"; unidadId: string | null } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [actividades, setActividades] = useState<ActividadLista[] | null>(null);
  const archivoMiniatura = useRef<HTMLInputElement>(null);

  // Las actividades del curso (para el bloque «Actividad calificada»). Se recargan al volver de esa pestaña.
  useEffect(() => {
    if (editor.falta || pestana === "actividades") return;
    let vivoEfecto = true;
    void getActividadesAdmin(editor.id).then((r) => {
      if (vivoEfecto) setActividades(r.items.map((a) => ({ id: a.id, title: a.title })));
    });
    return () => {
      vivoEfecto = false;
    };
  }, [editor.id, editor.falta, pestana]);

  // Avisa antes de salir de la página si hay cambios sin guardar.
  useEffect(() => {
    if (!sucio) return;
    const aviso = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    addEventListener("beforeunload", aviso);
    return () => removeEventListener("beforeunload", aviso);
  }, [sucio]);

  // Ctrl+S (o Cmd+S) guarda sin tener que ir al botón.
  const guardarRef = useRef<() => Promise<boolean>>(async () => false);
  useEffect(() => {
    guardarRef.current = guardar;
  });
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (sucio && !ocupado) void guardarRef.current();
      }
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, [sucio, ocupado]);

  // Si el paso elegido ya no existe (se quitó, se descartó un cambio…), no se muestra nada hasta elegir otro.
  const seleccionado = useMemo(() => {
    if (!sel) return null;
    const u = doc.unidades.find((x) => x.id === sel.unidadId);
    const p = u?.pasos.find((x) => x.id === sel.pasoId);
    return u && p ? { u, p, i: u.pasos.indexOf(p) } : null;
  }, [doc, sel]);

  // ---------- cambios sobre el borrador (en pantalla) ----------
  const cambiar = (fn: (d: CursoDoc) => CursoDoc) => setDoc((d) => fn(d));
  const cambiarUnidad = (id: string, fn: (u: UnidadDoc) => UnidadDoc) => cambiar((d) => ({ ...d, unidades: d.unidades.map((u) => (u.id === id ? fn(u) : u)) }));
  const cambiarPaso = (unidadId: string, pasoId: string, fn: (p: PasoDoc) => PasoDoc) => cambiarUnidad(unidadId, (u) => ({ ...u, pasos: u.pasos.map((p) => (p.id === pasoId ? fn(p) : p)) }));

  // ---------- guardar y publicar ----------
  async function guardar(): Promise<boolean> {
    setOcupado(true);
    const r = await guardarBorrador(editor.id, doc);
    setOcupado(false);
    if (!r.ok) {
      notify(r.error);
      return false;
    }
    setGuardado(r.doc);
    setDoc(r.doc);
    notify("Todo guardado");
    return true;
  }
  async function publicar() {
    if (sucio && !(await guardar())) return;
    setOcupado(true);
    const r = await publicarCambios(editor.id);
    setOcupado(false);
    if (!r.ok) return notify(r.error);
    setGuardado(r.doc);
    setDoc(r.doc);
    setVivo(r.doc);
    setPublicado(true);
    notify("Publicado: las personas ya ven esta versión");
    router.refresh();
  }
  async function quitarDePublicado() {
    const ok = await confirmDelete({ title: "¿Quitar el curso del catálogo?", message: "Las personas dejarán de ver el curso. Tu contenido y tus cambios se conservan, y puedes volver a publicarlo cuando quieras.", confirmLabel: "Sí, quitar", peligro: false });
    if (!ok) return;
    setOcupado(true);
    const r = await despublicarCurso(editor.id);
    setOcupado(false);
    if (r.ok) setPublicado(false);
    notify(r.ok ? "El curso ya no se ve (queda como borrador)" : r.error);
    router.refresh();
  }
  async function descartarCambios() {
    const ok = await confirmDelete({ title: "¿Descartar los cambios sin guardar?", message: `Se pierde lo que cambiaste desde el último guardado${cambios.texto ? ` (${cambios.texto})` : ""}.`, confirmLabel: "Sí, descartar" });
    if (ok) setDoc(guardado);
  }
  async function volverAPublicado() {
    const ok = await confirmDelete({ title: "¿Volver a lo publicado?", message: "Se borra tu borrador guardado y el curso queda como lo ven las personas hoy.", confirmLabel: "Sí, volver" });
    if (!ok) return;
    setOcupado(true);
    const r = await descartarBorrador(editor.id);
    setOcupado(false);
    if (!r.ok) return notify(r.error);
    setDoc(r.doc);
    setGuardado(r.doc);
    setVivo(r.doc);
    notify("Listo: el borrador volvió a lo publicado");
  }
  // La vista previa lee el borrador guardado: si hay cambios, se guardan primero.
  async function verComoEstudiante() {
    if (doc.unidades.length === 0) return notify("Agrega al menos una sección para ver el curso.");
    const i = Math.max(0, doc.unidades.findIndex((u) => u.id === sel?.unidadId));
    const ventana = window.open("about:blank", "_blank");
    if (sucio && !(await guardar())) return ventana?.close();
    const direccion = `/formacion/${editor.id}/previa/${i + 1}`;
    if (ventana) ventana.location.href = direccion;
    else window.open(direccion, "_blank");
  }
  function alternarVisible() {
    if (publicado) void quitarDePublicado();
    else void publicar();
  }

  // ---------- secciones ----------
  function aceptarUnidad(e: React.FormEvent) {
    e.preventDefault();
    if (!unidadForm) return;
    const titulo = unidadForm.title.trim();
    if (!titulo) return notify("Escribe el nombre de la sección.");
    const minutos = Math.max(0, Math.min(10000, Math.round(Number(unidadForm.durationMinutes)) || 0));
    if (unidadForm.id) {
      cambiarUnidad(unidadForm.id, (u) => ({ ...u, title: titulo, description: unidadForm.description.trim(), durationMinutes: minutos }));
    } else {
      cambiar((d) => ({ ...d, unidades: [...d.unidades, { id: nuevoId(), title: titulo, description: unidadForm.description.trim(), durationMinutes: minutos, pasos: [] }] }));
    }
    setUnidadForm(null);
  }
  // Se elimina al instante y aparece «Deshacer» unos segundos (así no hace falta confirmar cada vez).
  function conDeshacer(mensaje: string, aplicar: () => void) {
    const antes = { doc, sel };
    aplicar();
    runDeferred(() => {}, {
      message: mensaje,
      undo: () => {
        setDoc(antes.doc);
        setSel(antes.sel);
      },
    });
  }
  function quitarUnidad(u: UnidadDoc) {
    conDeshacer("Sección eliminada", () => {
      cambiar((d) => ({ ...d, unidades: d.unidades.filter((x) => x.id !== u.id) }));
      if (sel?.unidadId === u.id) setSel(null);
    });
  }
  function agregarSeccion(): string {
    const id = nuevoId();
    cambiar((d) => ({ ...d, unidades: [...d.unidades, { id, title: "Nueva sección", description: "", durationMinutes: 0, pasos: [] }] }));
    return id;
  }
  function duplicarUnidad(i: number) {
    const copia = copiaDeUnidad(doc.unidades[i], " (copia)");
    cambiar((d) => ({ ...d, unidades: [...d.unidades.slice(0, i + 1), copia, ...d.unidades.slice(i + 1)] }));
    notify("Sección duplicada: la copia quedó justo debajo");
  }

  // ---------- pasos ----------
  function agregarPaso(unidadId: string) {
    const u = doc.unidades.find((x) => x.id === unidadId);
    if (!u) return;
    if (u.pasos.length >= MAX_PASOS_POR_SECCION) return notify(`Una sección admite hasta ${MAX_PASOS_POR_SECCION} pasos.`);
    const p = pasoNuevo(nuevoId(), `Paso ${u.pasos.length + 1}`);
    cambiarUnidad(unidadId, (x) => ({ ...x, pasos: [...x.pasos, p] }));
    setCerradas((s) => new Set([...s].filter((y) => y !== unidadId)));
    setSel({ unidadId, pasoId: p.id });
  }
  function quitarPaso(unidadId: string, p: PasoDoc) {
    conDeshacer("Paso eliminado", () => {
      cambiarUnidad(unidadId, (u) => ({ ...u, pasos: u.pasos.filter((x) => x.id !== p.id) }));
      if (sel?.pasoId === p.id) setSel(null);
    });
  }
  function duplicarPaso(unidadId: string, p: PasoDoc) {
    const copia = copiaDePaso(p, " (copia)");
    cambiarUnidad(unidadId, (u) => {
      const i = u.pasos.findIndex((x) => x.id === p.id);
      return { ...u, pasos: [...u.pasos.slice(0, i + 1), copia, ...u.pasos.slice(i + 1)] };
    });
    setSel({ unidadId, pasoId: copia.id });
  }
  // Cambia el paso de sección (queda al final de la nueva).
  function moverPasoASeccion(destinoId: string) {
    if (!seleccionado || destinoId === seleccionado.u.id) return;
    const { u, p } = seleccionado;
    cambiar((d) => ({
      ...d,
      unidades: d.unidades.map((x) => (x.id === u.id ? { ...x, pasos: x.pasos.filter((y) => y.id !== p.id) } : x.id === destinoId ? { ...x, pasos: [...x.pasos, p] } : x)),
    }));
    setCerradas((s) => new Set([...s].filter((y) => y !== destinoId)));
    setSel({ unidadId: destinoId, pasoId: p.id });
  }

  // ---------- bloques del paso elegido ----------
  function agregarBloque(tipo: TipoBloque) {
    if (!seleccionado) return;
    if (seleccionado.p.bloques.length >= MAX_BLOQUES_POR_PASO) return notify(`Un paso admite hasta ${MAX_BLOQUES_POR_PASO} bloques.`);
    cambiarPaso(seleccionado.u.id, seleccionado.p.id, (p) => ({ ...p, bloques: [...p.bloques, bloqueNuevo(tipo, nuevoId(), nuevoId)] }));
  }
  function aplicarPlantilla(tipos: TipoBloque[]) {
    if (!seleccionado) return;
    if (seleccionado.p.bloques.length + tipos.length > MAX_BLOQUES_POR_PASO) return notify(`Un paso admite hasta ${MAX_BLOQUES_POR_PASO} bloques.`);
    cambiarPaso(seleccionado.u.id, seleccionado.p.id, (p) => ({ ...p, bloques: [...p.bloques, ...tipos.map((t) => bloqueNuevo(t, nuevoId(), nuevoId))] }));
  }
  const cambiarBloques = (fn: (b: BloqueDoc[]) => BloqueDoc[]) => seleccionado && cambiarPaso(seleccionado.u.id, seleccionado.p.id, (p) => ({ ...p, bloques: fn(p.bloques) }));
  function quitarBloque(b: BloqueDoc) {
    conDeshacer(`Bloque «${nombreBloque(b.tipo)}» eliminado`, () => cambiarBloques((bs) => bs.filter((x) => x.id !== b.id)));
  }

  // ---------- archivos: imágenes, audios, PDF y archivos del curso ----------
  const subir: SubirArchivo = async (file, destino: DestinoArchivo) => {
    const regla = REGLAS_SUBIDA[destino];
    const mime = tipoDeArchivo(file.name, file.type, destino);
    if (!regla.tipos[mime]) {
      notify(regla.mal);
      return null;
    }
    if (file.size > regla.maxMB * 1024 * 1024) {
      notify(`El archivo pesa más de ${regla.maxMB} MB. Redúcelo e inténtalo de nuevo.`);
      return null;
    }
    try {
      const prep = await prepararSubidaCurso(editor.id, destino, mime);
      if (!prep.ok) {
        notify(prep.error);
        return null;
      }
      const { error } = await createClient().storage.from("cursos").uploadToSignedUrl(prep.path, prep.token, file, { contentType: mime });
      if (error) {
        notify("No se pudo subir el archivo. Inténtalo de nuevo.");
        return null;
      }
      const dir = await direccionArchivoCurso(editor.id, prep.path);
      if (!dir.ok) {
        notify(dir.error);
        return null;
      }
      notify("Archivo cargado. Pulsa «Guardar cambios» para conservarlo.");
      return { url: dir.url, nombre: file.name, tamano: file.size };
    } catch {
      notify("No se pudo subir el archivo. Inténtalo de nuevo.");
      return null;
    }
  };
  async function subirMiniatura(file: File, input: HTMLInputElement) {
    setOcupado(true);
    const r = await subir(file, "miniatura");
    setOcupado(false);
    input.value = "";
    if (r) cambiar((d) => ({ ...d, thumbnailUrl: r.url }));
  }

  // ---------- importar ----------
  function importado(r: { unidades: UnidadDoc[]; pasos: PasoDoc[] }) {
    if (!importar) return;
    if (importar.modo === "seccion") {
      cambiar((d) => ({ ...d, unidades: [...d.unidades, ...r.unidades] }));
      notify(`${r.unidades.length} ${r.unidades.length === 1 ? "sección traída" : "secciones traídas"} al final del curso. Pulsa «Guardar cambios» para conservarlas.`);
    } else if (importar.unidadId) {
      const destino = importar.unidadId;
      const ultimo = r.pasos[r.pasos.length - 1];
      cambiarUnidad(destino, (u) => ({ ...u, pasos: [...u.pasos, ...r.pasos].slice(0, MAX_PASOS_POR_SECCION) }));
      if (ultimo) setSel({ unidadId: destino, pasoId: ultimo.id });
      notify(`${r.pasos.length} ${r.pasos.length === 1 ? "paso traído" : "pasos traídos"}. Pulsa «Guardar cambios» para conservarlos.`);
    }
    setImportar(null);
  }

  // ---------- datos del curso ----------
  function aceptarDatosCurso(e: React.FormEvent) {
    e.preventDefault();
    if (!cursoForm) return;
    cambiar((d) => ({ ...d, title: cursoForm.title.trim(), topic: cursoForm.topic.trim(), description: cursoForm.description.trim() }));
    setCursoForm(null);
  }

  if (editor.falta) {
    return (
      <div>
        <div className={adm.cab}>
          <div>
            <div className={adm.eyebrow}>
              <Link href="/admin/cursos" style={{ color: "inherit" }}>
                ← Cursos
              </Link>
            </div>
            <h1>Falta un paso en la base de datos</h1>
          </div>
        </div>
        <div className={styles.aviso} role="alert">
          <h2>Corre la migración 35</h2>
          <p>
            El nuevo editor de cursos (secciones, pasos y bloques) necesita una tabla que todavía no existe. Abre el SQL Editor de Supabase, pega el contenido de <b>supabase/migraciones/35-cursos-bloques.sql</b> y ejecútalo. Después recarga esta página: tus cursos actuales se convierten solos, sin perder nada.
          </p>
        </div>
      </div>
    );
  }

  const nSecciones = doc.unidades.length;
  const nPasos = doc.unidades.reduce((n, u) => n + u.pasos.length, 0);
  const nActividades = actividades?.length ?? 0;
  const hayCambiosSinPublicar = sucio || sinPublicar;
  const pestanas = [
    { v: "contenido" as const, t: "Contenido", i: "lista", n: null as number | null },
    { v: "actividades" as const, t: "Actividades", i: "actividad", n: actividades === null ? null : nActividades },
    { v: "participantes" as const, t: "Participantes", i: "personas", n: null as number | null },
  ];

  return (
    <div className={styles.raiz}>
      <section className={styles.cab}>
        <div className={styles.cabTxt}>
          <p className={styles.ceja}>
            <Link href="/admin/cursos">Cursos</Link> / {doc.title}
          </p>
          <h1>
            <span>{doc.title}</span>
            <span className={`${styles.estado} ${publicado ? "" : styles.estadoBorrador}`}>{publicado ? "Publicado" : "Borrador"}</span>
          </h1>
          <p className={styles.cabMeta}>
            <span>
              <Ico k="etiqueta" size={15} />
              {doc.topic}
            </span>
            <span>
              <Ico k="lista" size={15} />
              {nSecciones} {nSecciones === 1 ? "sección" : "secciones"} · {nPasos} {nPasos === 1 ? "paso" : "pasos"}
            </span>
            <button type="button" className={styles.linkAcc} onClick={() => setCursoForm({ title: doc.title, description: doc.description, topic: doc.topic })}>
              <Ico k="lapiz" size={15} />
              Datos del curso
            </button>
          </p>
        </div>
        <div className={styles.cabAcc}>
          <button type="button" className={styles.btn} onClick={() => setPestana("actividades")}>
            <Ico k="actividad" size={16} />
            Actividades
          </button>
          <button type="button" className={styles.btn} onClick={verComoEstudiante}>
            <Ico k="ojo" size={16} />
            Vista del estudiante
          </button>
          {publicado && !hayCambiosSinPublicar ? (
            <button type="button" className={styles.btn} disabled={ocupado} onClick={quitarDePublicado}>
              <Ico k="check" size={16} />
              Despublicar
            </button>
          ) : (
            <button type="button" className={`${styles.btn} ${styles.btnPri}`} disabled={ocupado} onClick={publicar}>
              <Ico k="check" size={16} />
              Publicar
            </button>
          )}
        </div>
      </section>

      <section className={styles.ajustes}>
        <div className={`${styles.tarjeta} ${styles.ajuste}`}>
          <span className={styles.ajusteIco}>
            <Ico k="ojo" size={20} />
          </span>
          <div className={styles.ajusteTxt}>
            <b>Visible en el catálogo</b>
            <small>{publicado ? "Las personas ven este curso en el catálogo." : "Oculto: las personas todavía no lo ven. Al activarlo se publica."}</small>
          </div>
          <button type="button" role="switch" aria-checked={publicado} aria-label="Visible en el catálogo" className={styles.switch} disabled={ocupado} onClick={alternarVisible} />
        </div>
        <div className={`${styles.tarjeta} ${styles.ajuste}`}>
          <div className={`${styles.mini} ${doc.thumbnailUrl ? styles.miniLleno : ""}`}>
            {doc.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- imagen pública de Supabase Storage
              <img src={doc.thumbnailUrl} alt="Miniatura del curso" />
            ) : (
              <span>
                Sin
                <br />
                miniatura
              </span>
            )}
          </div>
          <div className={styles.ajusteTxt}>
            <b>Miniatura del curso</b>
            <small>Se ve en el catálogo y en «Mis cursos». JPG, PNG o WebP, hasta 5 MB, formato 16:9.</small>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <input ref={archivoMiniatura} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => e.target.files?.[0] && subirMiniatura(e.target.files[0], e.target)} />
            <button type="button" className={`${styles.btn} ${styles.btnSm}`} disabled={ocupado} onClick={() => archivoMiniatura.current?.click()}>
              <Ico k="subirArchivo" size={16} />
              {doc.thumbnailUrl ? "Cambiar" : "Subir"}
            </button>
            {doc.thumbnailUrl && (
              <button type="button" className={`${styles.btn} ${styles.btnSm} ${styles.btnGhost}`} disabled={ocupado} onClick={() => cambiar((d) => ({ ...d, thumbnailUrl: null }))}>
                Quitar
              </button>
            )}
          </div>
        </div>
      </section>

      {!sucio && publicado && sinPublicar && (
        <p className={adm.descPill} style={{ marginTop: 16 }} role="status">
          Tus cambios están guardados, pero todavía no publicados: las personas siguen viendo la versión anterior. Pulsa «Publicar» cuando termines.{" "}
          <button type="button" className={adm.enlaceBtn} onClick={volverAPublicado} disabled={ocupado}>
            Volver a lo publicado
          </button>
        </p>
      )}

      <div className={styles.tabs} role="tablist">
        {pestanas.map((t) => (
          <button key={t.v} type="button" role="tab" aria-selected={pestana === t.v} className={`${styles.tab} ${pestana === t.v ? styles.tabOn : ""}`} onClick={() => setPestana(t.v)}>
            <Ico k={t.i} size={18} />
            {t.t}
            {t.n !== null && <small>{t.n}</small>}
          </button>
        ))}
      </div>

      {pestana === "participantes" ? (
        <div className={styles.otraVista}>
          <Participantes cursoId={editor.id} />
        </div>
      ) : pestana === "actividades" ? (
        <div className={styles.otraVista}>
          <ActividadesEditor cursoId={editor.id} />
        </div>
      ) : (
        <section className={styles.cuerpo}>
          <Arbol
            doc={doc}
            guardado={guardado}
            selPaso={sel?.pasoId ?? null}
            cerradas={cerradas}
            filtro={filtro}
            onFiltro={setFiltro}
            onSelect={(unidadId, pasoId) => setSel({ unidadId, pasoId })}
            onToggle={(id) =>
              setCerradas((s) => {
                const n = new Set(s);
                if (n.has(id)) n.delete(id);
                else n.add(id);
                return n;
              })
            }
            onToggleTodas={(cerrar) => setCerradas(cerrar ? new Set(doc.unidades.map((u) => u.id)) : new Set())}
            onAddSeccion={agregarSeccion}
            onRenombrar={(id, titulo) => cambiarUnidad(id, (u) => ({ ...u, title: titulo.slice(0, 300) }))}
            onDetalles={(u) => setUnidadForm({ id: u.id, title: u.title, description: u.description, durationMinutes: u.durationMinutes ? String(u.durationMinutes) : "" })}
            onMoverSeccion={(i, d) => cambiar((x) => ({ ...x, unidades: mover(x.unidades, i, d) }))}
            onDuplicarSeccion={duplicarUnidad}
            onQuitarSeccion={quitarUnidad}
            onAddPaso={agregarPaso}
            onMoverPaso={(unidadId, i, d) => cambiarUnidad(unidadId, (u) => ({ ...u, pasos: mover(u.pasos, i, d) }))}
            onDuplicarPaso={duplicarPaso}
            onQuitarPaso={quitarPaso}
            onImportarPaso={(unidadId) => setImportar({ modo: "paso", unidadId })}
            onTraerSecciones={() => setImportar({ modo: "seccion", unidadId: null })}
          />

          <div className={styles.panel}>
            <div className={styles.guardar}>
              <div className={styles.guardarRuta}>
                {seleccionado ? (
                  <>
                    Editando en <b>{seleccionado.u.title}</b> › <b>{seleccionado.p.title || "Paso sin nombre"}</b>
                  </>
                ) : (
                  "Elige un paso para editarlo"
                )}
              </div>
              <span className={`${styles.estadoG} ${sucio ? styles.estadoGSucio : ""}`} role="status">
                {sucio ? `${cambios.total} ${cambios.total === 1 ? "cambio" : "cambios"} sin guardar` : "Todo guardado"}
              </span>
              <button type="button" className={`${styles.btn} ${styles.btnSm}`} disabled={ocupado || !sucio} onClick={descartarCambios}>
                Descartar
              </button>
              <button type="button" className={`${styles.btn} ${styles.btnSm} ${styles.btnPri}`} disabled={ocupado || !sucio} onClick={guardar}>
                {ocupado ? "Un momento…" : "Guardar cambios"} <span className={styles.kbd}>Ctrl S</span>
              </button>
            </div>

            {!seleccionado ? (
              <div className={`${styles.tarjeta} ${styles.vacio}`}>
                <span className={styles.vacioIco}>
                  <Ico k="lista" size={24} />
                </span>
                <b>{nPasos === 0 ? "Aún no hay pasos" : "Elige un paso para editarlo"}</b>
                <span>{nSecciones === 0 ? "Crea una sección y agrega tu primer paso desde la columna de la izquierda." : "Toca un paso de la estructura, o agrega uno nuevo con «Agregar paso»."}</span>
              </div>
            ) : (
              <>
                <div className={`${styles.tarjeta} ${styles.pasoDatos}`}>
                  <div className={styles.campo}>
                    <label htmlFor="paso-nombre">Nombre del paso</label>
                    <input id="paso-nombre" className={styles.input} value={seleccionado.p.title} maxLength={300} onChange={(e) => cambiarPaso(seleccionado.u.id, seleccionado.p.id, (p) => ({ ...p, title: e.target.value }))} />
                    <span className={styles.ayuda}>
                      {tipoDePaso(seleccionado.p)} · {cuentaBloques(seleccionado.p.bloques.length)}
                    </span>
                  </div>
                  <div className={styles.campo}>
                    <label htmlFor="paso-seccion">Sección</label>
                    <select id="paso-seccion" className={styles.select} value={seleccionado.u.id} onChange={(e) => moverPasoASeccion(e.target.value)}>
                      {doc.unidades.map((u, i) => (
                        <option key={u.id} value={u.id}>
                          {i + 1}. {u.title}
                        </option>
                      ))}
                    </select>
                    <span className={styles.ayuda}>Cambia el paso de sección.</span>
                  </div>
                </div>

                {seleccionado.p.bloques.map((b, i) => (
                  <BloqueEditor
                    key={b.id}
                    b={b}
                    n={i + 1}
                    total={seleccionado.p.bloques.length}
                    onChange={(nuevo) => cambiarBloques((bs) => bs.map((x) => (x.id === b.id ? nuevo : x)))}
                    onMover={(d) => cambiarBloques((bs) => mover(bs, i, d))}
                    onDuplicar={() => cambiarBloques((bs) => [...bs.slice(0, i + 1), copiaDeBloque(b), ...bs.slice(i + 1)])}
                    onQuitar={() => quitarBloque(b)}
                    subir={subir}
                    actividades={actividades}
                    avisar={notify}
                  />
                ))}

                <section className={`${styles.tarjeta} ${styles.agregar}`} aria-label="Agregar bloque">
                  <h3>AGREGAR BLOQUE</h3>
                  <p>Elige qué quieres sumar a este paso. Puedes reordenarlos después.</p>
                  <div className={styles.tipos}>
                    {BLOQUES_INFO.map((t) => (
                      <button key={t.tipo} type="button" className={styles.tipo} style={{ ["--c" as string]: COLOR_BLOQUE[t.tipo] }} onClick={() => agregarBloque(t.tipo)}>
                        <span className={styles.tipoIco}>
                          <Ico k={t.tipo} size={19} />
                        </span>
                        <span>
                          <b>{t.nombre}</b>
                          <small>{t.ayuda}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className={styles.plantillas}>
                    Plantillas rápidas:
                    {PLANTILLAS.map((p) => (
                      <button key={p.nombre} type="button" className={`${styles.btn} ${styles.btnSm}`} onClick={() => aplicarPlantilla(p.tipos)}>
                        {p.titulo}
                      </button>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>
        </section>
      )}

      {/* Datos del curso */}
      <Drawer
        open={!!cursoForm}
        eyebrow="Editar"
        title="Datos del curso"
        onClose={() => setCursoForm(null)}
        footer={
          <>
            <button type="submit" form="curso-datos-form" className={`${adm.btn} ${adm.btnP}`}>
              Listo
            </button>
            <button type="button" className={`${adm.btn} ${adm.btnG}`} onClick={() => setCursoForm(null)}>
              Cancelar
            </button>
          </>
        }
      >
        {cursoForm && (
          <form id="curso-datos-form" onSubmit={aceptarDatosCurso} className={adm.form}>
            <div className={`${adm.campo} ${adm.campoFull}`}>
              <label htmlFor="cd-titulo">Nombre del curso</label>
              <input id="cd-titulo" required value={cursoForm.title} onChange={(e) => setCursoForm({ ...cursoForm, title: e.target.value })} />
            </div>
            <div className={`${adm.campo} ${adm.campoFull}`}>
              <label htmlFor="cd-tema">Tema o categoría</label>
              <input id="cd-tema" required value={cursoForm.topic} onChange={(e) => setCursoForm({ ...cursoForm, topic: e.target.value })} />
            </div>
            <div className={`${adm.campo} ${adm.campoFull}`}>
              <label htmlFor="cd-desc">Descripción corta</label>
              <textarea id="cd-desc" required value={cursoForm.description} onChange={(e) => setCursoForm({ ...cursoForm, description: e.target.value })} />
              <small>Aparece en la tarjeta del catálogo.</small>
            </div>
          </form>
        )}
      </Drawer>

      {/* Sección: descripción y duración (el nombre se cambia tocándolo en la estructura) */}
      <Drawer
        open={!!unidadForm}
        eyebrow="Editar"
        title="Detalles de la sección"
        onClose={() => setUnidadForm(null)}
        footer={
          <>
            <button type="submit" form="unidad-form" className={`${adm.btn} ${adm.btnP}`}>
              Listo
            </button>
            <button type="button" className={`${adm.btn} ${adm.btnG}`} onClick={() => setUnidadForm(null)}>
              Cancelar
            </button>
          </>
        }
      >
        {unidadForm && (
          <form id="unidad-form" onSubmit={aceptarUnidad} className={adm.form}>
            <div className={`${adm.campo} ${adm.campoFull}`}>
              <label htmlFor="un-titulo">Nombre de la sección</label>
              <input id="un-titulo" required value={unidadForm.title} onChange={(e) => setUnidadForm({ ...unidadForm, title: e.target.value })} />
            </div>
            <div className={`${adm.campo} ${adm.campoFull}`}>
              <label htmlFor="un-desc">De qué trata (opcional)</label>
              <textarea id="un-desc" value={unidadForm.description} onChange={(e) => setUnidadForm({ ...unidadForm, description: e.target.value })} placeholder="Una o dos frases que expliquen la sección." />
            </div>
            <div className={adm.campo}>
              <label htmlFor="un-min">Duración aproximada en minutos (opcional)</label>
              <input id="un-min" type="number" min={0} value={unidadForm.durationMinutes} onChange={(e) => setUnidadForm({ ...unidadForm, durationMinutes: e.target.value })} />
            </div>
          </form>
        )}
      </Drawer>

      {importar && <ImportarDrawer cursoId={editor.id} modo={importar.modo} onClose={() => setImportar(null)} onListo={importado} avisar={notify} />}
    </div>
  );
}
