import type { Metadata } from "next";
import styles from "@/styles/plataforma.module.css";
import { createClient } from "@/lib/supabase/server";
import { getPerfil } from "@/lib/perfil";
import { prismaUrl } from "@/lib/prisma-url";
import { LISTA_PLANES, PLANES, precioMinimo } from "@/lib/membresia";
import { GRATITUD, MODALIDADES, PROGRAMA } from "@/lib/filantropia";
import { RUTAS } from "@/lib/plataforma";
import { Ico } from "@/components/plataforma/Ico";
import { Cab, Pag } from "@/components/plataforma/Pagina";

export const metadata: Metadata = { title: "Hazte miembro | PRISMA" };

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

// «Hazte miembro» sigue el documento de PENSER: programa de filantropía a la izquierda y modalidades de acompañamiento a la
// derecha. Se habla de contribución (no de pago). La contribución se hace en PRISMA, con la misma cuenta.
export default async function Membresia() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [{ membresia }, { data: datos }] = await Promise.all([getPerfil(), user ? supabase.from("profiles").select("referral_code").eq("id", user.id).maybeSingle() : Promise.resolve({ data: null })]);
  const codigo = (datos?.referral_code as string | null) ?? null;
  const gestionar = prismaUrl("/perfil?tab=membresia");
  const esMiembro = membresia.tipo === "miembro";
  const planActual = membresia.tipo === "miembro" ? membresia.plan : null;

  return (
    <Pag color={RUTAS.membresia.color}>
      <Cab ruta={RUTAS.membresia} sub="Programa de filantropía individual de PENSER: tu contribución mensual apoya causas educativas en América Latina y, en gratitud, recibes beneficios." />

      <div className={styles.estadoM} aria-live="polite">
        <Ico k={esMiembro ? "corona" : "etiqueta"} />
        {membresia.tipo === "miembro" ? (
          <div>
            <b>Eres miembro</b> <span>{membresia.vence ? `Tu acompañamiento está vigente hasta el ${fecha(membresia.vence)}.` : "Tu acompañamiento está vigente."}</span>
          </div>
        ) : membresia.tipo === "prueba" ? (
          <div>
            <b>Prueba gratis</b> <span>{membresia.dias === 1 ? "Te queda 1 día." : `Te quedan ${membresia.dias} días.`} Puedes leer una muestra de cada libro.</span>
          </div>
        ) : (
          <div>
            <b>{membresia.pruebaTermino ? "Tu prueba gratis terminó" : "Todavía no eres miembro"}</b> <span>Las formaciones y actividades siguen disponibles para ti.</span>
          </div>
        )}
      </div>

      <div className={styles.filan}>
        {/* Izquierda: el programa de filantropía */}
        <section className={styles.filanProg} aria-label="Programa de filantropía">
          <span className={styles.filanOjo}>
            <Ico k="corona" size={14} /> Filantropía PENSER
          </span>
          <h2>{PROGRAMA.titulo}</h2>
          {PROGRAMA.parrafos.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <p className={styles.filanGratitud}>{PROGRAMA.gratitud}</p>

          <h3>{PROGRAMA.plataformaTitulo}</h3>
          <ul className={styles.filanLista}>
            {PROGRAMA.plataforma.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>

          <h3>{PROGRAMA.academicosTitulo}</h3>
          <ul className={styles.filanLista}>
            {PROGRAMA.academicos.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>

          <p className={styles.filanLlamado}>{PROGRAMA.llamado}</p>
        </section>

        {/* Derecha: modalidades de acompañamiento */}
        <section className={styles.filanMod} aria-label={PROGRAMA.modalidadesTitulo}>
          <h2>{PROGRAMA.modalidadesTitulo}</h2>
          <p className={styles.filanSub}>Contribución mensual. Los descuentos por referidos se aplican solos cada mes.</p>
          <div className={styles.filanPlanes}>
            {LISTA_PLANES.map((p) => {
              const t = MODALIDADES[p.id];
              const actual = esMiembro && planActual === p.id;
              const etiqueta = actual ? "TU MODALIDAD" : t.badge?.toUpperCase();
              return (
                <article key={p.id} className={`${styles.plan} ${actual || t.badge === "Recomendado" ? styles.destacado : ""}`}>
                  {etiqueta && <span className={styles.planTag}>{etiqueta}</span>}
                  <h3>{t.nombre}</h3>
                  <span className={styles.p}>
                    US${p.precio}
                    <small>/mes</small>
                  </span>
                  <span className={styles.planTg}>{t.tag}</span>

                  <h4 className={styles.planSub}>{GRATITUD}</h4>
                  <ul>
                    {t.beneficios.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                  <h4 className={styles.planSub}>{t.plataformaTitulo}</h4>
                  <ul>
                    {t.plataforma.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>

                  {p.maxReferidos > 0 ? (
                    <p className={styles.planRef}>
                      Invita hasta {p.maxReferidos} amigos: tu contribución baja US${p.descuentoPorReferido} cada mes por cada uno, hasta US${precioMinimo(p)} al mes.
                    </p>
                  ) : (
                    <p className={styles.planRef}>Contribución fija, sin descuento por referidos.</p>
                  )}

                  {gestionar ? (
                    <a className={`${styles.btn} ${actual ? styles.btnG : styles.btnOro}`} href={`${gestionar}&plan=${p.id}`} target="_blank" rel="noreferrer">
                      {actual ? (
                        "Renovar mi contribución"
                      ) : (
                        <>
                          <Ico k="corona" size={18} />
                          {esMiembro ? "Cambiar de modalidad" : "Quiero contribuir"}
                        </>
                      )}
                    </a>
                  ) : (
                    <p className={styles.nota}>Para hacerte miembro, entra a PRISMA con tu misma cuenta.</p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>

      <div className={styles.secT}>
        <h2>Cómo funciona “Invita a un amigo” (Partner Support y Philanthropist Support)</h2>
      </div>
      <div className={styles.pasos3}>
        <div className={styles.paso3}>
          <em>01</em>
          <i>
            <Ico k="compartir" />
          </i>
          <b>Comparte tu código</b>
          <span>Envía tu código de miembro a un amigo o familiar.</span>
          {codigo && <span className={styles.codigo}>{codigo}</span>}
        </div>
        <div className={styles.paso3}>
          <em>02</em>
          <i>
            <Ico k="comunidad" />
          </i>
          <b>Se une al programa</b>
          <span>Al registrarse entra con tu código como recomendado.</span>
        </div>
        <div className={styles.paso3}>
          <em>03</em>
          <i>
            <Ico k="etiqueta" />
          </i>
          <b>Tu contribución baja</b>
          <span>
            –US$5 cada mes por cada amigo activo, de forma automática: hasta 2 amigos en Partner Support (mínimo US${precioMinimo(PLANES.plus)}) y hasta 6 en Philanthropist Support (mínimo US${precioMinimo(PLANES.premium)}).
          </span>
        </div>
      </div>
    </Pag>
  );
}
