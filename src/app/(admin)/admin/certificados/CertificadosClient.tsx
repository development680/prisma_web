"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/admin.module.css";
import { Drawer } from "../Drawer";
import { EmptyState, PlusIcon } from "../SharedUi";
import { useAdminUi } from "../AdminUiContext";
import { emitirCertificadoManual, revocarCertificado, type CertificadoAdmin } from "@/lib/admin/actividades-actions";

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });

export function CertificadosClient({ items, cursos, falta, error }: { items: CertificadoAdmin[]; cursos: { id: string; titulo: string }[]; falta: boolean; error?: string }) {
  const router = useRouter();
  const { confirmDelete, notify } = useAdminUi();
  const [texto, setTexto] = useState("");
  const [form, setForm] = useState<{ correo: string; cursoId: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  const visibles = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return items.filter((c) => !t || `${c.nombre} ${c.correo} ${c.cursoTitulo} ${c.codigo}`.toLowerCase().includes(t));
  }, [items, texto]);

  async function emitir(ev: React.FormEvent) {
    ev.preventDefault();
    if (!form) return;
    setGuardando(true);
    const r = await emitirCertificadoManual(form.cursoId, { correo: form.correo });
    setGuardando(false);
    if (!r.ok) return notify(r.error);
    setForm(null);
    notify(r.nuevo ? "Certificado emitido: la persona recibió un aviso" : "Esa persona ya tenía el certificado de este curso");
    router.refresh();
  }

  async function retirar(c: CertificadoAdmin) {
    const ok = await confirmDelete({ title: "¿Retirar este certificado?", message: `Se borra el certificado de ${c.nombre} en «${c.cursoTitulo}». El enlace con su código dejará de funcionar. Si la persona vuelve a cumplir los requisitos, se emite uno nuevo.`, confirmLabel: "Sí, retirar" });
    if (!ok) return;
    const r = await revocarCertificado(c.id);
    notify(r.ok ? "Certificado retirado" : r.error);
    if (r.ok) router.refresh();
  }

  return (
    <div>
      <div className={styles.cab}>
        <div>
          <div className={styles.eyebrow}>Personas</div>
          <h1>Certificados</h1>
          <p>Los certificados salen solos cuando una persona aprueba todas las actividades de un curso y termina todas sus unidades. Aquí puedes ver los emitidos y emitir uno a mano.</p>
        </div>
        <div className={styles.cabAcc}>
          <button type="button" className={`${styles.btn} ${styles.btnP}`} disabled={falta} onClick={() => setForm({ correo: "", cursoId: cursos[0]?.id ?? "" })}>
            <PlusIcon />
            Emitir a mano
          </button>
        </div>
      </div>

      {falta ? (
        <EmptyState title="Falta un paso en la base de datos" text="Esta pantalla necesita la migración 34 (archivo supabase/migraciones/34-actividades-certificados.sql). Pégala en el editor SQL de Supabase, ejecútala y recarga esta página." />
      ) : error ? (
        <EmptyState title="No se pudieron leer los certificados" text={error} />
      ) : items.length === 0 ? (
        <EmptyState title="Todavía no se ha emitido ningún certificado" text="Aparecerán aquí cuando alguien complete un curso con actividades, o cuando emitas uno a mano." />
      ) : (
        <>
          <div style={{ margin: "0 0 16px" }}>
            <input aria-label="Buscar" placeholder="Buscar por nombre, correo, curso o código" value={texto} onChange={(ev) => setTexto(ev.target.value)} style={{ width: "100%", minHeight: 46, padding: "0 16px", borderRadius: 14, border: "1px solid var(--hair-2)", background: "var(--surface-1)", color: "var(--ink)", font: "inherit" }} />
          </div>
          <div className={styles.filas}>
            {visibles.map((c) => (
              <div key={c.id} className={styles.fila}>
                <div className={styles.filaCuerpo}>
                  <h3>
                    {c.nombre} <span className={styles.badge}>{c.origen === "manual" ? "A mano" : "Automático"}</span>
                  </h3>
                  <p>{c.cursoTitulo}</p>
                  <div className={styles.filaMeta}>
                    <span>{c.correo}</span>
                    <span>{c.codigo}</span>
                    <span>{fecha(c.emitido)}</span>
                  </div>
                </div>
                <div className={styles.filaAcc}>
                  <a className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} href={`/certificado/${c.codigo}`} target="_blank" rel="noopener noreferrer">
                    Ver
                  </a>
                  <button type="button" className={`${styles.btn} ${styles.btnG} ${styles.btnMini}`} onClick={() => retirar(c)}>
                    Retirar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <Drawer
        grande
        open={!!form}
        eyebrow="Certificados"
        title="Emitir un certificado a mano"
        onClose={() => setForm(null)}
        footer={
          <>
            <button type="submit" form="certificado-form" disabled={guardando} className={`${styles.btn} ${styles.btnP}`}>
              {guardando ? "Emitiendo…" : "Emitir certificado"}
            </button>
            <button type="button" className={`${styles.btn} ${styles.btnG}`} onClick={() => setForm(null)}>
              Cancelar
            </button>
          </>
        }
      >
        {form && (
          <form id="certificado-form" onSubmit={emitir} className={styles.form}>
            <p className={`${styles.pasoAyuda} ${styles.campoFull}`} style={{ margin: 0 }}>
              Úsalo para un caso especial (por ejemplo, alguien que hizo el curso por otro medio). No exige actividades aprobadas. La persona recibe un aviso en su campanita.
            </p>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="ce-correo">Correo de la persona</label>
              <input id="ce-correo" type="email" required value={form.correo} onChange={(ev) => setForm({ ...form, correo: ev.target.value })} placeholder="nombre@correo.com" />
            </div>
            <div className={`${styles.campo} ${styles.campoFull}`}>
              <label htmlFor="ce-curso">Curso</label>
              <select id="ce-curso" required value={form.cursoId} onChange={(ev) => setForm({ ...form, cursoId: ev.target.value })}>
                {cursos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.titulo}
                  </option>
                ))}
              </select>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
}
