import { clasificarRecurso } from "./recursos";
import { PASOS } from "./pasos";
import { AJUSTES_QUIZ, type BloqueDoc, type PasoDoc } from "./bloques";

// Los cursos hechos antes de los bloques libres tenían siete pasos fijos por unidad (introducción, material,
// podcast, RAC, lecturas, cuestionario y explicación). Aquí se convierten a pasos con bloques, sin perder nada:
// cada unidad queda con los mismos pasos de siempre, pero ahora editables como cualquier otro.

export type UnidadAntigua = {
  recursos: { id: string; kind: string; step: string | null; title: string; url: string; description: string }[];
  explanationHtml: string;
  preguntas: { id: string; question: string; options: string[]; correctIndex: number }[];
  bienvenida?: { imagen: string | null; texto: string } | null; // solo la primera unidad
};

const escapar = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const parrafos = (s: string) =>
  s
    .split(/\n{2,}/)
    .map((p) => `<p>${escapar(p.trim()).replace(/\n/g, "<br>")}</p>`)
    .join("");

// idDe(clave) da el id de cada paso y bloque: en la base son fijos (así convertir dos veces no duplica), en un borrador son al azar.
export function pasosDeUnidadAntigua(u: UnidadAntigua, idDe: (clave: string) => string): PasoDoc[] {
  const pasos: PasoDoc[] = [];

  function agregar(clave: string, titulo: string, bloques: BloqueDoc[]) {
    if (bloques.length > 0) pasos.push({ id: idDe(`paso:${clave}`), title: titulo, bloques });
  }

  function bloquesDeRecursos(clave: string, soloEnlaces: boolean): BloqueDoc[] {
    const salida: BloqueDoc[] = [];
    let n = 0;
    const id = () => idDe(`bloque:${clave}:${n++}`);
    for (const r of u.recursos.filter((x) => (x.step ?? "material") === clave)) {
      const vista = clasificarRecurso(r.url);
      if (!vista) continue;
      const titulo = r.title.trim();
      if (vista.tipo === "youtube") salida.push({ id: id(), tipo: "video", url: r.url, titulo });
      else if (vista.tipo === "audio") salida.push({ id: id(), tipo: "audio", url: r.url, titulo });
      else if (vista.tipo === "drive" && !soloEnlaces) salida.push({ id: id(), tipo: "pdf", url: r.url, nombre: titulo, tamano: 0, titulo, descargar: false });
      else salida.push({ id: id(), tipo: "boton", texto: titulo || "Abrir", url: r.url, nueva: true });
      if (r.description.trim()) salida.push({ id: id(), tipo: "texto", html: parrafos(r.description) });
    }
    return salida;
  }

  if (u.bienvenida && (u.bienvenida.imagen || u.bienvenida.texto.trim())) {
    const bloques: BloqueDoc[] = [];
    if (u.bienvenida.imagen) bloques.push({ id: idDe("bloque:bienvenida:0"), tipo: "imagen", url: u.bienvenida.imagen, alt: "Bienvenida al curso", pie: "" });
    if (u.bienvenida.texto.trim()) bloques.push({ id: idDe("bloque:bienvenida:1"), tipo: "texto", html: parrafos(u.bienvenida.texto) });
    agregar("bienvenida", "Bienvenida", bloques);
  }

  for (const def of PASOS) {
    if (def.clave === "cuestionario") {
      if (u.preguntas.length > 0) {
        agregar("cuestionario", def.titulo, [
          {
            id: idDe("bloque:cuestionario:0"),
            tipo: "quiz",
            ...AJUSTES_QUIZ,
            preguntas: u.preguntas.map((q) => ({ id: q.id, question: q.question, options: q.options, correctIndex: q.correctIndex, explanation: "" })),
          },
        ]);
      }
      continue;
    }
    const bloques = bloquesDeRecursos(def.clave, def.clave === "lecturas");
    if (def.clave === "explicacion" && u.explanationHtml.trim()) bloques.unshift({ id: idDe("bloque:explicacion:texto"), tipo: "texto", html: u.explanationHtml });
    agregar(def.clave, def.titulo, bloques);
  }
  return pasos;
}
