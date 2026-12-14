import type { Metadata } from "next";
import Link from "next/link";
import { getPerfil } from "@/lib/perfil";
import { prismaUrl } from "@/lib/prisma-url";
import styles from "@/styles/facil.module.css";
import { IconoVolver } from "@/components/facil/iconos";
import { DatosForm } from "./DatosForm";

export const metadata: Metadata = { title: "Mis datos | PRISMA" };

export default async function DatosPage() {
  const perfil = await getPerfil();
  const cambiarCorreo = prismaUrl("/perfil");

  return (
    <div className={styles.pagina}>
      <Link href="/perfil" className={styles.volver}>
        <IconoVolver size={26} />
        Mi cuenta
      </Link>

      <header>
        <p className={styles.eyebrow}>Mi cuenta</p>
        <h1 className={styles.titulo}>
          Mis <span className={styles.enfasis}>datos</span>
        </h1>
        <p className={styles.lead}>Cambia lo que quieras y toca «Guardar».</p>
      </header>

      <DatosForm nombre={perfil.nombre} apellido={perfil.apellido} celular={perfil.celular} ciudad={perfil.ciudad} />

      <section className={styles.nota}>
        <b>Tu correo</b>
        <span>{perfil.email}</span>
        <small>
          El correo es el que usas para entrar y no se cambia desde esta pantalla.
          {cambiarCorreo && (
            <>
              {" "}
              Si necesitas cambiarlo, hazlo en{" "}
              <a href={cambiarCorreo} target="_blank" rel="noreferrer">
                PRISMA
              </a>
              .
            </>
          )}
        </small>
      </section>
    </div>
  );
}
