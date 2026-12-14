"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/admin.module.css";
import { createClient } from "@/lib/supabase/client";
import { Drawer } from "../Drawer";
import { Chip, EditButton, DeleteButton, EmptyState, PlusIcon } from "../SharedUi";
import { useAdminUi } from "../AdminUiContext";
import { eliminarMultimedia, guardarMultimedia, prepararSubidaMultimedia, direccionArchivoMultimedia, publicarMultimedia } from "@/lib/admin/multimedia-actions";
import { SECCIONES_MM, TIPOS_MM, type MultimediaAdmin, type SeccionMM, type TipoMM } from "@/lib/multimedia-admin";
import { getYoutubeVideoId } from "@/lib/youtube";

type Form = {
  id?: string;
  seccion: SeccionMM;
  titulo: string;
  descripcion: string;
  serie: string;
  duracion: string;
  imagenUrl: string;
  tipo: TipoMM;
  url: string;
  position: string;
  published: boolean;
};

const MIME_AUDIO: Record<string, string> = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", webm: "audio/webm" };
const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"];

const nombreSeccion = (s: SeccionMM) => SECCIONES_MM.find((x) => x.valor === s)?.nombre ?? s;
const nombreTipo = (t: TipoMM) => TIPOS_MM.find((x) => x.valor === t)?.nombre ?? t;

function vacio(seccion: SeccionMM): Form {
  return { seccion, titulo: "", descripcion: "", serie: "", duracion: "", imagenUrl: "", tipo: seccion === "podcast" ? "audio" : "youtube", url: "", position: "", published: false };
}

function miniaturaDe(i: { tipo: TipoMM; url: string; imagenUrl: string | null }): string | null {
  if (i.imagenUrl) return i.imagenUrl;
  if (i.tipo === "youtube") {
    const id = getYoutubeVideoId(i.url);
    if (id) return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  }
  return null;
}

function IcoPlay() {
  return (
    <svg className={styles.ico} width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

export function MultimediaClient({ items, falta, error }: { items: MultimediaAdmin[]; falta: boolean; error?: string }) {
  const router = useRouter();
  const { confirmDelete, notify } = useAdminUi();
  const [seccion, setSeccion] = useState<SeccionMM | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState<"audio" | "imagen" | null>(null);
  const [nombreAudio, setNombreAudio] = useState("");
  const archivoAudio = useRef<HTMLInputElement>(null);
  const archivoImagen = useRef<HTMLInputElement>(null);

  const visibles = useMemo(() => items.filter((i) => !seccion || i.seccion === seccion), [items, seccion]);
  const series = useMemo(() => [...new Set(items.map((i) => i.serie).filter(Boolean))], [items]);
  const cuenta = (s: SeccionMM) => items.filter((i) => i.seccion === s).length;

  function abrirNuevo() {
    setNombreAudio("");
    setForm(vacio(seccion ?? "empoderamiento"));
  }
  function abrirEditar(i: MultimediaAdmin) {
    setNombreAudio("");
    setForm({ id: i.id, seccion: i.seccion, titulo: i.titulo, descripcion: i.descripcion, serie: i.serie, duracion: i.duracion, imagenUrl: i.imagenUrl ?? "", tipo: i.tipo, url: i.url, position: String(i.position), published: i.published });
  }

  async function guardar(publicar: "1" | "0" | "") {
    if (!form) return;
    setGuardando(true);
    const fd = new FormData();
    if (form.id) fd.set("id", form.id);
    fd.set("seccion", form.seccion);
    fd.set("titulo", form.titulo);
    fd.set("descripcion", form.descripcion);
    fd.set("serie", form.serie);
    fd.set("duracion", form.duracion);
    fd.set("imagen_url", form.imagenUrl);
    fd.set("tipo", form.tipo);
    fd.set("url", form.url);
    fd.set("position", form.position);
    fd.set("publicar", publicar);
    const r = await guardarMultimedia(fd);
    setGuardando(false);
    if (!r.ok) return notify(r.error);
    setForm(null);
    notify(publicar === "1" ? "Guardado y publicado" : form.id ? "Cambios guardados" : "Guardado como borrador: aún no lo ve nadie");
    router.refresh();
  }

  async function alternar(i: MultimediaAdmin) {
    const r = await publicarMultimedia(i.id, !i.published);
    notify(r.ok ? (i.published ? "Ocultado: ya no se ve" : "Publicado: ya se ve en PRISMA") : (r.error ?? "No se pudo cambiar"));
    router.refresh();
  }

  async function eliminar(i: MultimediaAdmin) {
    const ok = await confirmDelete({ title: "¿Eliminar este contenido?", message: `Vas a eliminar "${i.titulo}". Esto no se puede deshacer.` });
    if (!ok) return;
    const r = await eliminarMultimedia(i.id);
    notify(r.ok ? "Contenido eliminado" : (r.error ?? "No se pudo eliminar"));
    router.refresh();
  }

  async function subir(destino: "audio" | "imagen", file: File, input: HTMLInputElement | null) {
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const mime = destino === "audio" ? (file.type.startsWith("audio/") ? file.type : (MIME_AUDIO[extension] ?? "")) : file.type;
    if (destino === "audio" && !mime) return notify("El audio debe ser MP3, M4A, WAV, OGG o AAC.");
    if (destino === "imagen" && !TIPOS_IMAGEN.includes(mime)) return notify("La imagen debe ser JPG, PNG o WEBP.");
    if (destino === "imagen" && file.size > 5 * 1024 * 1024) return notify("La imagen pesa más de 5 MB. Redúcela e inténtalo de nuevo.");
    if (file.size > 50 * 1024 * 1024) return notify("El archivo pesa más de 50 MB. Comprime el audio (por ejemplo a MP3) e inténtalo de nuevo.");
    setSubiendo(destino);
    try {
      const prep = await prepararSubidaMultimedia(destino, mime);
      if (!prep.ok) return notify(prep.error);
      const { error: errSubida } = await createClient().storage.from("cursos").uploadToSignedUrl(prep.path, prep.token, file, { contentType: mime });
      if (errSubida) return notify("No se pudo subir el archivo. Inténtalo de nuevo.");
      const dir = await direccionArchivoMultimedia(prep.path);
      if (!dir.ok) return notify(dir.error);
      if (destino === "audio") {
        setNombreAudio(file.name);
        setForm((f) => (f ? { ...f, url: dir.url, titulo: f.titulo || file.name.replace(/\.[a-z0-9]+$/i, "") } : f));
      } else {
        setForm((f) => (f ? { ...f, imagenUrl: dir.url } : f));
        notify("Imagen cargada. Pulsa «Guardar» para conservar el cambio.");
      }
    } catch {
      notify("No se pudo subir el archivo. Inténtalo de nuevo.");
    } finally {
      setSubiendo(null);
      if (input) input.value = "";
    }
  }

  const tipoActual = form ? TIPOS_MM.find((t) => t.valor === form.tipo) : null;
  const miniaturaForm = form ? miniaturaDe({ tipo: form.tipo, url: form.url, imagenUrl: form.imagenUrl || null }) : null;

  return (
    <div>
      <div className={styles.cab}>
        <div>
          <div className={styles.eyebrow}>Publicaciones</div>
          <h1>Podcast y videos</h1>
          <p>Aquí cargas lo que se ve en las secciones Podcast, Empoderamiento y Global Education de PRISMA. Cada contenido nace como borrador: solo se ve cuando lo publicas.</p>
        </div>
        <div className={styles.cabAcc}>
          <button type="button" className={`${styles.btn} ${styles.btnP}`} onClick={abrirNuevo} disabled={falta}>
            <PlusIcon />
            Nuevo contenido
          </button>
        </div>
      </div>

      {falta ? (
        <EmptyState title="Falta un paso en la base de datos" text="Esta pantalla necesita la migración 28 (archivo supabase/migraciones/28-multimedia.sql). Pégala en el editor SQL de Supabase, ejecútala y recarga esta página." />
      ) : error ? (
        <EmptyState title="No se pudo leer el contenido" text={error} />
      ) : (
        <>
          <div className={styles.chips}>
            <Chip active={seccion === null} onClick={() => setSeccion(null)} count={items.length}>
              Todo
            </Chip>
            {SECCIONES_MM.map((s) => (
              <Chip key={s.valor} active={seccion === s.valor} onClick={() => setSeccion(s.valor)} count={cuenta(s.valor)}>
                {s.nombre}
              </Chip>
            ))}
          </div>

          {visibles.length === 0 ? (
            <EmptyState title="Todavía no hay contenido aquí" text="Carga tu primer video o episodio: pega el enlace de YouTube o sube el audio." actionLabel="Nuevo contenido" onAction={abrirNuevo} />
          ) : (
            <div className={styles.filas}>
              {visibles.map((i) => {
                const mini = miniaturaDe(i);
                return (
                  <div key={i.id} className={styles.fila}>
                    <span className={styles.filaV}>
                      {mini ? (
                        // eslint-disable-next-line @next/next/no-img-element -- miniatura subida o de YouTube
                        <img src={mini} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }} />
                      ) : (
                        <IcoPlay />
                      )}
                    </span>
                    <div className={styles.filaCuerpo}>
                      <h3>
                        {i.titulo} <span className={`${styles.badge} ${i.published ? styles.badgeOk : styles.badgeOff}`}>{i.published ? "Publicado" : "Borrador"}</span>
                      </h3>
                      {i.descripcion && <p>{i.descripcion}</p>}
                      <div className={styles.filaMeta}>
                        <span>{nombreSeccion(i.seccion)}</span>
                        <span>{nombreTipo(i.tipo)}</span>
                        {i.serie && <span>{i.serie}</span>}
                        {i.duracion && <span>{i.duracion}</span>}
                        <span>Orden {i.position}</span>
                      </div>
                    </div>
                    <div className={styles.filaAcc}>
                      <button type="button" className={`${styles.btn} ${i.published ? styles.btnG : styles.btnP} ${styles.btnMini}`} onClick={() => alternar(i)}>
                        {i.published ? "Ocultar" : "Publicar"}
                      </button>
                      <EditButton onClick={() => abrirEditar(i)} />
                      <DeleteButton onClick={() => eliminar(i)} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <Drawer
        open={!!form}
        grande
        eyebrow={form?.id ? "Editar" : "Nuevo"}
        title={form?.id ? "Datos del contenido" : "Nuevo contenido"}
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
            id="multimedia-form"
            onSubmit={(e) => {
              e.preventDefault();
              guardar("");
            }}
            className={styles.form}
          >
            <div className={styles.campo}>
              <label htmlFor="mm-seccion">Sección</label>
              <select id="mm-seccion" value={form.seccion} onChange={(e) => setForm({ ...form, seccion: e.target.value as SeccionMM })}>
                {SECCIONES_MM.map((s) => (
                  <option key={s.valor} value={s.valor}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.campo}>
              <label htmlFor="mm-orden">Orden en la lista</label>
              <input id="mm-orden" type="number" min={1} max={9999} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="Vacío = al final" />
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="mm-titulo">Título</label>
              <input id="mm-titulo" required maxLength={200} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ej: Tu jardín por dentro" />
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="mm-desc">Descripción</label>
              <textarea id="mm-desc" maxLength={2000} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} placeholder="Una o dos frases sobre lo que se encuentra aquí." />
            </div>
            <div className={styles.campo}>
              <label htmlFor="mm-serie">Serie (opcional)</label>
              <input id="mm-serie" list="mm-series" maxLength={120} value={form.serie} onChange={(e) => setForm({ ...form, serie: e.target.value })} placeholder="Ej: El jardinero de la mente" />
              <datalist id="mm-series">
                {series.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div className={styles.campo}>
              <label htmlFor="mm-duracion">Duración (opcional)</label>
              <input id="mm-duracion" maxLength={40} value={form.duracion} onChange={(e) => setForm({ ...form, duracion: e.target.value })} placeholder="Ej: 8 min" />
            </div>

            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="mm-tipo">¿Cómo se publica?</label>
              <select
                id="mm-tipo"
                value={form.tipo}
                onChange={(e) => {
                  setNombreAudio("");
                  setForm({ ...form, tipo: e.target.value as TipoMM, url: "" });
                }}
              >
                {TIPOS_MM.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.nombre}
                  </option>
                ))}
              </select>
              {tipoActual && <small style={{ color: "var(--ink-muted)" }}>{tipoActual.ayuda}</small>}
            </div>

            {form.tipo === "audio" && (
              <div className={`${styles.campo} ${styles.campoFull}`}>
                <label>Archivo de audio</label>
                <div className={styles.pdfCaja}>
                  <input ref={archivoAudio} type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg" hidden onChange={(e) => e.target.files?.[0] && subir("audio", e.target.files[0], e.target)} />
                  <div>
                    <button type="button" className={`${styles.btn} ${styles.btnP} ${styles.btnMini}`} disabled={subiendo !== null} onClick={() => archivoAudio.current?.click()}>
                      {subiendo === "audio" ? "Subiendo…" : nombreAudio || form.url ? "Cambiar audio" : "Subir audio desde mi computador"}
                    </button>
                  </div>
                  <small>{nombreAudio ? `✓ ${nombreAudio} listo.` : form.url ? "✓ Ya hay un audio cargado. Sube otro archivo si quieres cambiarlo." : "MP3, M4A, WAV, OGG o AAC, hasta 50 MB. Si pesa más, comprímelo a MP3."}</small>
                  {form.url && <audio controls preload="metadata" src={form.url} style={{ width: "100%" }} />}
                </div>
              </div>
            )}

            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="mm-url">{form.tipo === "audio" ? "O pega el enlace directo de un MP3" : "Enlace"}</label>
              <input id="mm-url" required type="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder={form.tipo === "youtube" ? "https://www.youtube.com/watch?v=…" : form.tipo === "spotify" ? "https://open.spotify.com/episode/…" : "https://…"} />
            </div>

            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label>Imagen (opcional)</label>
              <div className={styles.pdfCaja}>
                <input ref={archivoImagen} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => e.target.files?.[0] && subir("imagen", e.target.files[0], e.target)} />
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <button type="button" className={`${styles.btn} ${styles.btnP} ${styles.btnMini}`} disabled={subiendo !== null} onClick={() => archivoImagen.current?.click()}>
                    {subiendo === "imagen" ? "Subiendo…" : form.imagenUrl ? "Cambiar imagen" : "Subir imagen"}
                  </button>
                  {form.imagenUrl && (
                    <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} onClick={() => setForm({ ...form, imagenUrl: "" })}>
                      Quitar
                    </button>
                  )}
                </div>
                <small>{form.tipo === "youtube" ? "Con YouTube se usa la miniatura del video si no subes otra imagen." : "JPG, PNG o WEBP, hasta 5 MB. Se muestra en formato horizontal."}</small>
                {miniaturaForm && (
                  // eslint-disable-next-line @next/next/no-img-element -- vista previa de la miniatura
                  <img src={miniaturaForm} alt="Vista previa" style={{ width: "100%", maxWidth: 360, aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 12 }} />
                )}
              </div>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
