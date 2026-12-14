import type { Metadata } from "next";
import { getLibrosCatalogo } from "@/lib/libros/catalogo";
import { getAvisos } from "@/lib/avisos";
import { COLORES_SERIE, RUTAS } from "@/lib/plataforma";
import { Cab, MuyPronto, Pag } from "@/components/plataforma/Pagina";
import { ListaLibros, type LibroItem } from "@/components/plataforma/ListaLibros";

export const metadata: Metadata = { title: "E-Books | PRISMA" };

export default async function Ebooks() {
  const [libros, avisos] = await Promise.all([getLibrosCatalogo(), getAvisos()]);
  const items: LibroItem[] = libros.map((l, i) => ({ id: l.id, titulo: l.title, autor: l.author, formato: l.format, precio: l.price, img: l.imageUrl, color: COLORES_SERIE[i % COLORES_SERIE.length] }));

  return (
    <Pag color={RUTAS.ebooks.color}>
      <Cab ruta={RUTAS.ebooks} sub="Lecturas con letra grande para tu bienestar. Lee una muestra de cada libro." />
      {items.length === 0 ? (
        <MuyPronto titulo="Los primeros libros llegan muy pronto" texto="Estamos preparando la biblioteca. Cuando esté lista, la vas a encontrar aquí." seccion="ebooks" avisado={avisos.includes("ebooks")} />
      ) : (
        <ListaLibros libros={items} />
      )}
    </Pag>
  );
}
