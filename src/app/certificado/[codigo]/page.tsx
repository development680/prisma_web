import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCertificadoPorCodigo } from "@/lib/certificados";
import { BotonImprimir } from "./BotonImprimir";
import styles from "./certificado.module.css";

export const metadata: Metadata = { title: "Certificado | PRISMA", robots: { index: false, follow: false } };

// Página pública del certificado: se entra con el código (sirve también para comprobar que es auténtico).
export default async function CertificadoPagina({ params }: PageProps<"/certificado/[codigo]">) {
  const { codigo } = await params;
  const c = await getCertificadoPorCodigo(codigo.toUpperCase());
  if (!c) notFound();
  const fecha = new Date(c.emitido).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

  return (
    <main className={styles.pagina}>
      <article className={styles.hoja} aria-label="Certificado">
        <p className={styles.marca}>PRISMA</p>
        <p className={styles.texto}>Se certifica que</p>
        <h1 className={styles.nombre}>{c.nombre}</h1>
        <p className={styles.texto}>completó con éxito el curso</p>
        <h2 className={styles.curso}>{c.cursoTitulo}</h2>
        <p className={styles.texto}>aprobando todas sus actividades. Emitido el {fecha}.</p>
        <p className={styles.codigo}>
          Código de verificación: <b>{c.codigo}</b>
        </p>
      </article>
      <div className={styles.acciones}>
        <BotonImprimir />
      </div>
    </main>
  );
}
