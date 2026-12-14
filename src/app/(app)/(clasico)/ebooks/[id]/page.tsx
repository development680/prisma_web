import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLibro } from "@/lib/libros/catalogo";
import { calcularAcceso } from "@/lib/libros/access";
import { prismaUrl } from "@/lib/prisma-url";
import styles from "@/styles/facil.module.css";
import { IconoLibros, IconoVolver } from "@/components/facil/iconos";
import { ElegirLibroBoton } from "@/components/libros/ElegirLibroBoton";

export async function generateMetadata({ params }: PageProps<"/ebooks/[id]">): Promise<Metadata> {
  const { id } = await params;
  const libro = await getLibro(id);
  return { title: libro ? `${libro.title} | PRISMA` : "Libro | PRISMA" };
}

const dias = (n: number) => `${n} ${n === 1 ? "día" : "días"}`;

export default async function LibroFacil({ params }: PageProps<"/ebooks/[id]">) {
  const { id } = await params;
  const libro = await getLibro(id);
  if (!libro) notFound();

  const acceso = await calcularAcceso(libro.id);
  // Comprar un libro o hacerse miembro se hace en PRISMA.
  const comprar = prismaUrl(`/ebooks/${libro.id}`);
  const membresia = prismaUrl("/perfil?tab=membresia");

  return (
    <div className={styles.pagina}>
      <Link href="/ebooks" className={styles.volver}>
        <IconoVolver size={26} />
        E-Books
      </Link>

      <section className={styles.ficha}>
        <div className={styles.fichaPortada}>
          {libro.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- portada en Supabase Storage, tamaño fijo por CSS
            <img src={libro.imageUrl} alt={`Portada de ${libro.title}`} />
          ) : (
            <span className={styles.libroSinPortada}>{libro.title}</span>
          )}
        </div>

        <div className={styles.fichaInfo}>
          <p className={styles.eyebrow}>Biblioteca PRISMA</p>
          <h1 className={styles.titulo}>{libro.title}</h1>
          <p className={styles.lead}>Por {libro.author}</p>
          <p className={styles.meta}>
            <IconoLibros size={24} />
            {libro.format}
            {libro.totalPages ? ` · ${libro.totalPages} páginas` : ""}
            {libro.hasPdf ? ` · muestra de ${libro.previewPages} páginas` : ""}
          </p>

          <div className={styles.panelLibro}>
            {!libro.hasPdf ? (
              <>
                <span className={styles.chip}>Próximamente</span>
                <p className={styles.panelTexto}>Este libro todavía no está disponible para leer ni descargar. Vuelve pronto.</p>
              </>
            ) : acceso.estado === "descarga" ? (
              <>
                <span className={`${styles.chip} ${styles.chipOk}`}>{acceso.compro ? "Es tuyo" : acceso.elegido ? "Elegido este mes" : "Incluido en tu acompañamiento"}</span>
                <p className={styles.panelTexto}>
                  {acceso.compro
                    ? "Compraste este libro: puedes descargarlo cuando quieras."
                    : acceso.elegido
                      ? `Lo elegiste como uno de tus ${acceso.cupoTotal} e-books de este mes con Follower Support (llevas ${acceso.cupoUsado} de ${acceso.cupoTotal}).`
                      : "Con tu modalidad de acompañamiento puedes descargar este libro y todos los de la biblioteca."}
                </p>
                <div className={styles.acciones}>
                  <a href={`/api/libros/${libro.id}/descargar`} className={`${styles.btn} ${styles.btnP}`}>
                    Descargar el libro (PDF)
                  </a>
                  <Link href={`/ebooks/${libro.id}/leer`} className={`${styles.btn} ${styles.btnS}`}>
                    Leer la muestra
                  </Link>
                </div>
              </>
            ) : acceso.estado === "cupo" ? (
              <>
                <span className={styles.chip}>
                  Follower Support · llevas {acceso.cupoUsado} de {acceso.cupoTotal} e-books este mes
                </span>
                <p className={styles.panelTexto}>
                  Con tu modalidad eliges <b>{acceso.cupoTotal} e-books completos cada mes</b>. Si eliges este, podrás descargarlo y leerlo completo durante el mes. Con Partner o Philanthropist Support tienes toda la biblioteca.
                </p>
                <div className={styles.acciones}>
                  <ElegirLibroBoton libroId={libro.id} restantes={(acceso.cupoTotal ?? 0) - acceso.cupoUsado} />
                  <Link href={`/ebooks/${libro.id}/leer`} className={`${styles.btn} ${styles.btnS}`}>
                    Leer la muestra
                  </Link>
                </div>
              </>
            ) : acceso.estado === "agotado" ? (
              <>
                <span className={styles.chip}>
                  Ya elegiste tus {acceso.cupoTotal} e-books de este mes
                </span>
                <p className={styles.panelTexto}>
                  El mes que viene podrás elegir otros. Mientras tanto puedes leer la muestra, comprar solo este libro o pasar a Partner o Philanthropist Support para tener toda la biblioteca.
                </p>
                <div className={styles.acciones}>
                  <Link href={`/ebooks/${libro.id}/leer`} className={`${styles.btn} ${styles.btnP}`}>
                    Leer la muestra
                  </Link>
                  {comprar && (
                    <a href={comprar} target="_blank" rel="noreferrer" className={`${styles.btn} ${styles.btnS}`}>
                      Comprarlo en PRISMA
                    </a>
                  )}
                  <Link href="/membresia" className={`${styles.btn} ${styles.btnS}`}>
                    Ver las modalidades
                  </Link>
                </div>
              </>
            ) : acceso.estado === "prueba" ? (
              <>
                <span className={styles.chip}>Prueba gratis · te quedan {dias(acceso.diasPrueba)}</span>
                <p className={styles.panelTexto}>
                  Durante tu prueba puedes <b>leer una muestra de {libro.previewPages} páginas</b>. Para descargar el libro completo, cómpralo o hazte miembro en PRISMA.
                </p>
                <div className={styles.acciones}>
                  <Link href={`/ebooks/${libro.id}/leer`} className={`${styles.btn} ${styles.btnP}`}>
                    Leer la muestra
                  </Link>
                  {comprar && (
                    <a href={comprar} target="_blank" rel="noreferrer" className={`${styles.btn} ${styles.btnS}`}>
                      Comprarlo en PRISMA
                    </a>
                  )}
                </div>
              </>
            ) : (
              <>
                <span className={styles.chip}>{acceso.tuvoPrueba ? "Tu prueba terminó" : "Solo para miembros o compradores"}</span>
                <p className={styles.panelTexto}>
                  {acceso.tuvoPrueba ? "Tus 15 días gratis ya pasaron. " : ""}
                  Compra solo este libro o acompaña a PENSER como miembro para leerlo y descargarlo.
                </p>
                <div className={styles.acciones}>
                  {comprar && (
                    <a href={comprar} target="_blank" rel="noreferrer" className={`${styles.btn} ${styles.btnP}`}>
                      Comprarlo en PRISMA
                    </a>
                  )}
                  {membresia && (
                    <a href={membresia} target="_blank" rel="noreferrer" className={`${styles.btn} ${styles.btnS}`}>
                      Hazte miembro
                    </a>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
