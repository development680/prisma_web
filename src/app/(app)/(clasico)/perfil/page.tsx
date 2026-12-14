import type { Metadata } from "next";
import Link from "next/link";
import { getPerfil, type EstadoMembresia } from "@/lib/perfil";
import { prismaUrl } from "@/lib/prisma-url";
import { signOut } from "@/lib/auth/actions";
import styles from "@/styles/facil.module.css";
import { IconoAfuera, IconoCandado, IconoFlecha, IconoLetra, IconoMembresia, IconoPerfil, IconoProgreso, IconoSalir } from "@/components/facil/iconos";

export const metadata: Metadata = { title: "Mi cuenta | PRISMA" };

function fecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
}

function resumenMembresia(m: EstadoMembresia): string {
  if (m.tipo === "miembro") return m.vence ? `Eres miembro hasta el ${fecha(m.vence)}.` : "Eres miembro.";
  if (m.tipo === "prueba") return `Prueba gratis: te ${m.dias === 1 ? "queda 1 día" : `quedan ${m.dias} días`}.`;
  return m.pruebaTermino ? "Tu prueba gratis terminó." : "Todavía no tienes membresía.";
}

export default async function PerfilFacil() {
  const perfil = await getPerfil();
  const nombreCompleto = [perfil.nombre, perfil.apellido].filter(Boolean).join(" ") || "Tu cuenta";
  const inicial = (perfil.nombre[0] ?? perfil.email[0] ?? "?").toUpperCase();
  const prisma = prismaUrl("/dashboard");

  return (
    <div className={styles.pagina}>
      <header className={styles.perfilCab}>
        <span className={styles.perfilAvatar} aria-hidden="true">
          {inicial}
        </span>
        <div>
          <p className={styles.eyebrow}>Mi cuenta</p>
          <h1 className={styles.titulo}>{nombreCompleto}</h1>
          <p className={styles.lead}>{perfil.email}</p>
        </div>
      </header>

      <section aria-label="Qué quieres revisar o cambiar">
        <h2 className={styles.subtitulo}>
          ¿Qué quieres <span className={styles.enfasis}>revisar</span>?
        </h2>
        <div className={styles.filas}>
          <Link href="/perfil/datos" className={styles.fila}>
            <span className={styles.filaIco}>
              <IconoPerfil size={34} />
            </span>
            <span className={styles.filaTxt}>
              <b>Mis datos</b>
              <span>Tu nombre, tu celular y tu ciudad.</span>
            </span>
            <IconoFlecha size={28} />
          </Link>

          <Link href="/perfil/apariencia" className={styles.fila}>
            <span className={styles.filaIco}>
              <IconoLetra size={34} />
            </span>
            <span className={styles.filaTxt}>
              <b>Letra y colores</b>
              <span>Haz el texto más grande o cambia los colores.</span>
            </span>
            <IconoFlecha size={28} />
          </Link>

          <Link href="/perfil/membresia" className={styles.fila}>
            <span className={styles.filaIco}>
              <IconoMembresia size={34} />
            </span>
            <span className={styles.filaTxt}>
              <b>Mi membresía</b>
              <span>{resumenMembresia(perfil.membresia)}</span>
            </span>
            <IconoFlecha size={28} />
          </Link>

          <Link href="/perfil/progreso" className={styles.fila}>
            <span className={styles.filaIco}>
              <IconoProgreso size={34} />
            </span>
            <span className={styles.filaTxt}>
              <b>Mi progreso</b>
              <span>Lo que has avanzado en formaciones y actividades.</span>
            </span>
            <IconoFlecha size={28} />
          </Link>

          <Link href="/perfil/contrasena" className={styles.fila}>
            <span className={styles.filaIco}>
              <IconoCandado size={34} />
            </span>
            <span className={styles.filaTxt}>
              <b>Mi contraseña</b>
              <span>Cámbiala cuando quieras.</span>
            </span>
            <IconoFlecha size={28} />
          </Link>

          {prisma && (
            <a href={prisma} target="_blank" rel="noreferrer" className={styles.fila}>
              <span className={styles.filaIco}>
                <IconoAfuera size={34} />
              </span>
              <span className={styles.filaTxt}>
                <b>Abrir PRISMA completa</b>
                <span>Más funciones: tienda, comunidad y todos los temas. Se abre en otra pestaña.</span>
              </span>
              <IconoFlecha size={28} />
            </a>
          )}
        </div>
      </section>

      <form action={signOut}>
        <button type="submit" className={`${styles.btn} ${styles.btnS}`}>
          <IconoSalir size={26} />
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
