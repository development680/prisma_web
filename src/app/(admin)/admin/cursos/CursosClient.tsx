"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "@/styles/admin.module.css";
import { Drawer } from "../Drawer";
import { EditButton, DeleteButton, EmptyState, PlusIcon } from "../SharedUi";
import { useAdminUi } from "../AdminUiContext";
import { guardarCurso, eliminarCurso, type CursoAdmin } from "@/lib/admin/courses-actions";

type FormCurso = { id?: string; title: string; description: string; topic: string };

function IcoCurso() {
  return (
    <svg className={styles.ico} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 9 12 4.5 21.5 9 12 13.5z" />
      <path d="M6.5 11.2v4.6c0 1.1 2.5 2.7 5.5 2.7s5.5-1.6 5.5-2.7v-4.6" />
    </svg>
  );
}

export function CursosClient({ cursos }: { cursos: CursoAdmin[] }) {
  const router = useRouter();
  const { confirmDelete, notify } = useAdminUi();
  const [drawer, setDrawer] = useState<FormCurso | null>(null);
  const [guardando, setGuardando] = useState(false);

  const temas = [...new Set(cursos.map((c) => c.topic))];

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!drawer) return;
    setGuardando(true);
    const fd = new FormData();
    if (drawer.id) fd.set("id", drawer.id);
    fd.set("title", drawer.title);
    fd.set("description", drawer.description);
    fd.set("topic", drawer.topic);
    const r = await guardarCurso(fd);
    setGuardando(false);
    if (!r.ok) {
      notify(r.error);
      return;
    }
    setDrawer(null);
    if (drawer.id) {
      notify("Cambios guardados");
      router.refresh();
    } else if (r.id) {
      notify("Curso creado: ahora agrégale secciones y pasos");
      router.push(`/admin/cursos/${r.id}`);
    }
  }

  async function eliminar(c: CursoAdmin) {
    const ok = await confirmDelete({
      title: "¿Eliminar este curso?",
      message: `Vas a eliminar "${c.title}" con sus ${c.unidades} ${c.unidades === 1 ? "sección" : "secciones"} y ${c.pasos} ${c.pasos === 1 ? "paso" : "pasos"}. También se borra el avance de las personas que lo estaban haciendo. Esto no se puede deshacer.`,
    });
    if (!ok) return;
    const fd = new FormData();
    fd.set("id", c.id);
    const r = await eliminarCurso(fd);
    notify(r.ok ? "Curso eliminado" : r.error);
    router.refresh();
  }

  return (
    <div>
      <div className={styles.cab}>
        <div>
          <div className={styles.eyebrow}>Formación</div>
          <h1>Cursos</h1>
          <p>Cada curso tiene secciones y cada sección tiene pasos libres, armados con bloques: texto, imagen, video, audio, presentación, archivo, botón, quiz y actividad calificada. Un curso solo lo ven las personas cuando lo publicas.</p>
        </div>
        <div className={styles.cabAcc}>
          <button type="button" className={`${styles.btn} ${styles.btnP}`} onClick={() => setDrawer({ title: "", description: "", topic: "" })}>
            <PlusIcon />
            Nuevo curso
          </button>
        </div>
      </div>

      {cursos.length === 0 ? (
        <EmptyState title="Todavía no hay cursos" text="Crea el primero y luego arma sus secciones y pasos." actionLabel="Nuevo curso" onAction={() => setDrawer({ title: "", description: "", topic: "" })} />
      ) : (
        <div className={styles.filas}>
          {cursos.map((c) => {
            return (
              <div key={c.id} className={styles.fila}>
                <span className={styles.filaV}>
                  <IcoCurso />
                </span>
                <div className={styles.filaCuerpo}>
                  <h3>
                    {c.title} <span className={`${styles.badge} ${c.published ? styles.badgeOk : styles.badgeOff}`}>{c.published ? "Publicado" : "Borrador"}</span>
                  </h3>
                  <p>{c.description}</p>
                  <div className={styles.filaMeta}>
                    <span>{c.topic}</span>
                    <span>
                      {c.unidades} {c.unidades === 1 ? "sección" : "secciones"}
                    </span>
                    <span>
                      {c.pasos} {c.pasos === 1 ? "paso" : "pasos"}
                    </span>
                  </div>
                </div>
                <div className={styles.filaAcc}>
                  <Link href={`/admin/cursos/${c.id}`} className={`${styles.btn} ${styles.btnP} ${styles.btnMini}`}>
                    Cargar contenido
                  </Link>
                  <EditButton onClick={() => setDrawer({ id: c.id, title: c.title, description: c.description, topic: c.topic })} />
                  <DeleteButton onClick={() => eliminar(c)} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Drawer
        open={!!drawer}
        eyebrow={drawer?.id ? "Editar" : "Nuevo"}
        title={drawer?.id ? "Datos del curso" : "Nuevo curso"}
        onClose={() => setDrawer(null)}
        footer={
          <>
            <button type="submit" form="curso-form" disabled={guardando} className={`${styles.btn} ${styles.btnP}`}>
              {guardando ? "Guardando…" : "Guardar"}
            </button>
            <button type="button" className={`${styles.btn} ${styles.btnG}`} onClick={() => setDrawer(null)}>
              Cancelar
            </button>
          </>
        }
      >
        {drawer && (
          <form id="curso-form" onSubmit={guardar} className={styles.form}>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="cu-titulo">Nombre del curso</label>
              <input id="cu-titulo" required value={drawer.title} onChange={(e) => setDrawer({ ...drawer, title: e.target.value })} placeholder="Ej: El arte de no tener jefe" />
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="cu-tema">Tema o categoría</label>
              <input id="cu-tema" required list="cu-temas" value={drawer.topic} onChange={(e) => setDrawer({ ...drawer, topic: e.target.value })} placeholder="Ej: Emprendimiento" />
              <datalist id="cu-temas">
                {temas.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="cu-desc">Descripción corta</label>
              <textarea id="cu-desc" required value={drawer.description} onChange={(e) => setDrawer({ ...drawer, description: e.target.value })} placeholder="De qué trata el curso y qué va a lograr la persona." />
              <small>Es el texto que se ve en la tarjeta del curso.</small>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
