import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { createClient } from "@/lib/supabase/server";
import { getPerfil } from "@/lib/perfil";
import { getLibrosCatalogo } from "@/lib/libros/catalogo";
import { periodoActual } from "@/lib/libros/access";
import { BENEFICIOS, CUPO_EBOOKS, ESTADO_TEXTO, BENEFICIO_POR_TIPO, esTipoBeneficio, type EstadoSolicitud } from "@/lib/beneficios";
import { MODALIDADES } from "@/lib/filantropia";
import { RUTAS } from "@/lib/plataforma";
import { Ico } from "@/components/plataforma/Ico";
import { Cab, Pag } from "@/components/plataforma/Pagina";
import { SolicitudBeneficio } from "./SolicitudBeneficio";

export const metadata: Metadata = { title: "Mis beneficios | PRISMA" };

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

// Lo que recibe cada miembro por acompañar las causas educativas de PENSER: el cupo de e-books de su modalidad y los beneficios
// que se piden (descuentos, postulaciones, CVLAC, Banco de Expertos), con el estado de cada solicitud.
export default async function Beneficios() {
  const { membresia } = await getPerfil();

  if (membresia.tipo !== "miembro") {
    return (
      <Pag color={RUTAS.beneficios.color}>
        <Cab ruta={RUTAS.beneficios} sub="Los beneficios son un gesto de gratitud de PENSER para quienes acompañan sus causas educativas con una contribución mensual." />
        <div className={styles.nota}>
          <b>Todavía no eres miembro</b>
          Conoce las modalidades de acompañamiento y sus beneficios.
          <div style={{ marginTop: 12 }}>
            <Link className={`${styles.btn} ${styles.btnOro}`} href="/membresia">
              <Ico k="corona" size={18} /> Hazte miembro
            </Link>
          </div>
        </div>
      </Pag>
    );
  }

  const plan = membresia.plan;
  const modalidad = MODALIDADES[plan];
  const cupo = CUPO_EBOOKS[plan];

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [{ data: picks }, { data: solicitudes }, libros] = await Promise.all([
    cupo !== null && user ? supabase.from("membership_picks").select("libro_id").eq("user_id", user.id).eq("periodo", periodoActual()) : Promise.resolve({ data: [] }),
    user ? supabase.from("beneficio_solicitudes").select("id, tipo, nombre, estado, respuesta, created_at").eq("user_id", user.id).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    getLibrosCatalogo(),
  ]);
  const elegidos = (picks ?? []).map((p) => libros.find((l) => l.id === p.libro_id)).filter((l) => !!l);
  const lista = (solicitudes ?? []).filter((s) => esTipoBeneficio(s.tipo));

  return (
    <Pag color={RUTAS.beneficios.color}>
      <Cab ruta={RUTAS.beneficios} sub="En gratitud por acompañar las causas educativas de PENSER en América Latina, estos son tus beneficios y cómo pedirlos." />

      <div className={styles.estadoM}>
        <Ico k="corona" />
        <div>
          <b>{modalidad.nombre}</b>{" "}
          <span>{membresia.vence ? `Tu acompañamiento está vigente hasta el ${fecha(membresia.vence)}.` : "Tu acompañamiento está vigente."}</span>
        </div>
      </div>

      <div className={styles.secT}>
        <h2>E-books</h2>
      </div>
      <div className={styles.nota}>
        {cupo === null ? (
          <>
            <b>Toda la biblioteca</b>
            Puedes leer y descargar completos todos los e-books, sin límite.
          </>
        ) : (
          <>
            <b>
              Este mes elegiste {elegidos.length} de {cupo} e-books
            </b>
            {elegidos.length > 0 ? (
              <ul className={styles.benLista}>
                {elegidos.map((l) => (
                  <li key={l.id}>
                    <Link href={`/ebooks/${l.id}`}>{l.title}</Link>
                  </li>
                ))}
              </ul>
            ) : (
              "Todavía no has elegido ninguno."
            )}
            El cupo se renueva cada mes. Entra a un libro y toca «Elegir este e-book».
          </>
        )}
        <div style={{ marginTop: 12 }}>
          <Link className={`${styles.btn} ${styles.btnG} ${styles.btnS}`} href="/ebooks">
            Ir a los e-books
          </Link>
        </div>
      </div>

      <div className={styles.secT}>
        <h2>Pide tus beneficios</h2>
      </div>
      <div className={styles.benGrid}>
        {BENEFICIOS.map((b) => {
          const limite = b.limite[plan];
          const propias = lista.filter((s) => s.tipo === b.tipo && s.estado !== "rechazada").length;
          const completo = limite !== null && propias >= limite;
          return (
            <article key={b.tipo} className={`${styles.ben} ${limite === 0 ? styles.benOff : ""}`}>
              <h3>{b.titulo}</h3>
              <p>{b.ayuda}</p>
              {limite === 0 ? (
                <span className={styles.benNota}>No está incluido en {modalidad.nombre}. Con Partner o Philanthropist Support sí.</span>
              ) : completo ? (
                <span className={styles.benNota}>Ya usaste {limite === 1 ? "el cupo" : `los ${limite} cupos`} de este beneficio.</span>
              ) : (
                <SolicitudBeneficio tipo={b.tipo} campoNombre={b.campoNombre} campoDetalle={b.campoDetalle} />
              )}
            </article>
          );
        })}
      </div>

      <div className={styles.secT}>
        <h2>Mis solicitudes</h2>
      </div>
      {lista.length === 0 ? (
        <div className={styles.nota}>Todavía no has pedido ningún beneficio.</div>
      ) : (
        <div className={styles.benSolicitudes}>
          {lista.map((s) => (
            <div key={s.id} className={styles.benSol}>
              <div>
                <b>{BENEFICIO_POR_TIPO[s.tipo as keyof typeof BENEFICIO_POR_TIPO].titulo}</b>
                <span>
                  {s.nombre} · {fecha(s.created_at)}
                </span>
                {s.respuesta && <em>Respuesta de PENSER: {s.respuesta}</em>}
              </div>
              <span className={`${styles.benEstado} ${styles[`benEstado_${s.estado}` as keyof typeof styles] ?? ""}`}>{ESTADO_TEXTO[s.estado as EstadoSolicitud]}</span>
            </div>
          ))}
        </div>
      )}
    </Pag>
  );
}
