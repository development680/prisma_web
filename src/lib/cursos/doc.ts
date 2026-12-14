import type { BloqueDoc, PasoDoc, PreguntaDoc } from "./bloques";

export type { BloqueDoc, PasoDoc, PreguntaDoc } from "./bloques";

// El curso que se edita en el panel, en un solo documento: es el "borrador". Al pulsar
// «Publicar» este documento se copia a las tablas que leen las personas.
// Una unidad es una sección del curso: tiene pasos y cada paso tiene bloques.
export type UnidadDoc = {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  pasos: PasoDoc[];
};
export type CursoDoc = {
  title: string;
  description: string;
  topic: string;
  thumbnailUrl: string | null;
  unidades: UnidadDoc[];
};

function canonicoBloque(b: BloqueDoc): BloqueDoc {
  switch (b.tipo) {
    case "texto":
      return { id: b.id, tipo: "texto", html: b.html.trim() };
    case "imagen":
      return { id: b.id, tipo: "imagen", url: b.url.trim(), alt: b.alt.trim(), pie: b.pie.trim() };
    case "video":
      return { id: b.id, tipo: "video", url: b.url.trim(), titulo: b.titulo.trim() };
    case "audio":
      return { id: b.id, tipo: "audio", url: b.url.trim(), titulo: b.titulo.trim() };
    case "pdf":
      return { id: b.id, tipo: "pdf", url: b.url.trim(), nombre: b.nombre.trim(), tamano: b.tamano || 0, titulo: b.titulo.trim(), descargar: !!b.descargar };
    case "archivo":
      return { id: b.id, tipo: "archivo", url: b.url.trim(), nombre: b.nombre.trim(), tamano: b.tamano || 0, descripcion: b.descripcion.trim() };
    case "boton":
      return { id: b.id, tipo: "boton", texto: b.texto.trim(), url: b.url.trim(), nueva: b.nueva };
    case "quiz":
      return {
        id: b.id,
        tipo: "quiz",
        minimo: b.minimo,
        intentos: b.intentos,
        mezclar: !!b.mezclar,
        mostrar: !!b.mostrar,
        preguntas: b.preguntas.map((q) => ({ id: q.id, question: q.question.trim(), options: q.options.map((o) => o.trim()), correctIndex: q.correctIndex, explanation: q.explanation.trim() })),
      };
    case "actividad":
      return { id: b.id, tipo: "actividad", actividadId: b.actividadId, texto: b.texto.trim() };
  }
}

// Misma forma y mismo orden de campos siempre: así dos documentos iguales se comparan como iguales
// (para saber si hay cambios sin guardar o sin publicar).
export function canonico(d: CursoDoc): CursoDoc {
  return {
    title: d.title.trim(),
    description: d.description.trim(),
    topic: d.topic.trim(),
    thumbnailUrl: d.thumbnailUrl || null,
    unidades: d.unidades.map((u) => ({
      id: u.id,
      title: u.title.trim(),
      description: u.description.trim(),
      durationMinutes: u.durationMinutes || 0,
      pasos: u.pasos.map((p) => ({ id: p.id, title: p.title.trim(), bloques: p.bloques.map(canonicoBloque) })),
    })),
  };
}

export function docsIguales(a: CursoDoc, b: CursoDoc): boolean {
  return JSON.stringify(canonico(a)) === JSON.stringify(canonico(b));
}

// ---------- ayudas para editar el borrador (todas puras: no tocan la base) ----------

const nuevoIdDoc = () => crypto.randomUUID();

export function copiaDeBloque(b: BloqueDoc): BloqueDoc {
  return b.tipo === "quiz" ? { ...b, id: nuevoIdDoc(), preguntas: b.preguntas.map((q) => ({ ...q, id: nuevoIdDoc(), options: [...q.options] })) } : { ...b, id: nuevoIdDoc() };
}

// Copia de un paso con ids nuevos (el paso, sus bloques y sus preguntas). Los archivos ya subidos se comparten:
// la copia apunta a las mismas direcciones.
export function copiaDePaso(p: PasoDoc, sufijo = ""): PasoDoc {
  return { id: nuevoIdDoc(), title: `${p.title}${sufijo}`.slice(0, 300), bloques: p.bloques.map(copiaDeBloque) };
}

export function copiaDeUnidad(u: UnidadDoc, sufijo = ""): UnidadDoc {
  return { ...u, id: nuevoIdDoc(), title: `${u.title}${sufijo}`.slice(0, 300), pasos: u.pasos.map((p) => copiaDePaso(p)) };
}

// Cambia de lugar el elemento i (delta -1 = arriba, +1 = abajo). Si no se puede, devuelve la misma lista.
export function mover<T>(lista: T[], i: number, delta: -1 | 1): T[] {
  const j = i + delta;
  if (i < 0 || j < 0 || i >= lista.length || j >= lista.length) return lista;
  const copia = [...lista];
  [copia[i], copia[j]] = [copia[j], copia[i]];
  return copia;
}

export const totalPasos = (d: CursoDoc) => d.unidades.reduce((n, u) => n + u.pasos.length, 0);

const datosDelCurso = (d: CursoDoc) => JSON.stringify([d.title, d.description, d.topic, d.thumbnailUrl]);
const datosUnidad = (u: UnidadDoc) => JSON.stringify([u.title, u.description, u.durationMinutes]);

// Los bloques de un paso tal como se guardan para las personas: el cuestionario lleva solo sus ajustes
// (las preguntas y sus respuestas correctas van aparte, en una tabla que las personas no pueden leer).
export function bloquesPublicos(bloques: BloqueDoc[]): unknown[] {
  return bloques.map((b) => (b.tipo === "quiz" ? { id: b.id, tipo: "quiz", minimo: b.minimo, intentos: b.intentos, mezclar: b.mezclar, mostrar: b.mostrar } : b));
}

type FilaPaso = { paso: PasoDoc; unidadId: string; i: number };

function pasosPorId(d: CursoDoc): Map<string, FilaPaso> {
  const m = new Map<string, FilaPaso>();
  for (const u of d.unidades) u.pasos.forEach((paso, i) => m.set(paso.id, { paso, unidadId: u.id, i }));
  return m;
}

const claveDePaso = (f: FilaPaso) => JSON.stringify([f.unidadId, f.i, f.paso.title, bloquesPublicos(f.paso.bloques)]);
const contenidoDePaso = (p: PasoDoc) => JSON.stringify([p.title, p.bloques]);

// Cuántos cambios hay entre dos versiones y cómo contarlos en una frase («2 pasos nuevos, 1 modificado»).
export function resumenCambios(antes: CursoDoc, despues: CursoDoc): { total: number; texto: string } {
  const a = canonico(antes);
  const b = canonico(despues);
  const idsA = new Set(a.unidades.map((u) => u.id));
  const idsB = new Set(b.unidades.map((u) => u.id));
  const unidadesA = new Map(a.unidades.map((u) => [u.id, u]));

  const seccionesNuevas = b.unidades.filter((u) => !idsA.has(u.id)).length;
  const seccionesQuitadas = a.unidades.filter((u) => !idsB.has(u.id)).length;
  const seccionesCambiadas = b.unidades.filter((u) => idsA.has(u.id) && datosUnidad(unidadesA.get(u.id)!) !== datosUnidad(u)).length;
  const ordenA = a.unidades.filter((u) => idsB.has(u.id)).map((u) => u.id);
  const ordenB = b.unidades.filter((u) => idsA.has(u.id)).map((u) => u.id);
  const seccionesReordenadas = JSON.stringify(ordenA) !== JSON.stringify(ordenB);

  const pa = pasosPorId(a);
  const pb = pasosPorId(b);
  const pasosNuevos = [...pb.keys()].filter((id) => !pa.has(id)).length;
  const pasosQuitados = [...pa.keys()].filter((id) => !pb.has(id)).length;
  const pasosModificados = [...pb.entries()].filter(([id, f]) => {
    const o = pa.get(id);
    return o && contenidoDePaso(o.paso) !== contenidoDePaso(f.paso);
  }).length;
  const pasosMovidos = [...pb.entries()].filter(([id, f]) => {
    const o = pa.get(id);
    return o && (o.unidadId !== f.unidadId || o.i !== f.i) && contenidoDePaso(o.paso) === contenidoDePaso(f.paso);
  }).length;
  const datos = datosDelCurso(a) !== datosDelCurso(b);

  const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
  const partes: string[] = [];
  if (datos) partes.push("datos del curso");
  if (seccionesNuevas) partes.push(plural(seccionesNuevas, "sección nueva", "secciones nuevas"));
  if (seccionesCambiadas) partes.push(plural(seccionesCambiadas, "sección renombrada", "secciones renombradas"));
  if (seccionesQuitadas) partes.push(plural(seccionesQuitadas, "sección quitada", "secciones quitadas"));
  if (seccionesReordenadas) partes.push("orden de las secciones");
  if (pasosNuevos) partes.push(plural(pasosNuevos, "paso nuevo", "pasos nuevos"));
  if (pasosModificados) partes.push(plural(pasosModificados, "paso modificado", "pasos modificados"));
  if (pasosQuitados) partes.push(plural(pasosQuitados, "paso quitado", "pasos quitados"));
  if (pasosMovidos) partes.push(plural(pasosMovidos, "paso movido", "pasos movidos"));
  const total = (datos ? 1 : 0) + seccionesNuevas + seccionesCambiadas + seccionesQuitadas + (seccionesReordenadas ? 1 : 0) + pasosNuevos + pasosModificados + pasosQuitados + pasosMovidos;
  return { total, texto: partes.join(", ") };
}

export type FilaPregunta = { q: PreguntaDoc; pasoId: string; unidadId: string; i: number };
export type PlanPublicacion = {
  datosDelCursoCambian: boolean;
  borrarUnidades: string[];
  escribirUnidades: { u: UnidadDoc; i: number }[];
  borrarPasos: string[];
  escribirPasos: FilaPaso[];
  borrarPreguntas: string[];
  escribirPreguntas: FilaPregunta[];
};

function preguntasPorId(d: CursoDoc): Map<string, FilaPregunta> {
  const m = new Map<string, FilaPregunta>();
  for (const u of d.unidades) {
    for (const p of u.pasos) {
      for (const b of p.bloques) {
        if (b.tipo !== "quiz") continue;
        b.preguntas.forEach((q, i) => m.set(q.id, { q, pasoId: p.id, unidadId: u.id, i }));
      }
    }
  }
  return m;
}

const claveDePregunta = (f: FilaPregunta) => JSON.stringify([f.pasoId, f.unidadId, f.i, f.q.question, f.q.options, f.q.correctIndex, f.q.explanation]);

// Qué hay que escribir en la base para pasar de lo publicado (vivo) a lo nuevo: solo lo que cambió, es nuevo o cambió de lugar.
// Las filas se identifican por su id; la posición es el lugar en la lista.
export function planDePublicacion(vivo: CursoDoc, nuevo: CursoDoc): PlanPublicacion {
  const a = canonico(vivo);
  const b = canonico(nuevo);
  const viejas = new Map(a.unidades.map((u, i) => [u.id, { u, i }]));
  const idsNuevos = new Set(b.unidades.map((u) => u.id));

  const escribirUnidades = b.unidades.flatMap((u, i) => {
    const v = viejas.get(u.id);
    return !v || v.i !== i || datosUnidad(v.u) !== datosUnidad(u) ? [{ u, i }] : [];
  });

  const pa = pasosPorId(a);
  const pb = pasosPorId(b);
  const escribirPasos = [...pb.values()].filter((f) => {
    const o = pa.get(f.paso.id);
    return !o || claveDePaso(o) !== claveDePaso(f);
  });

  const qa = preguntasPorId(a);
  const qb = preguntasPorId(b);
  const escribirPreguntas = [...qb.values()].filter((f) => {
    const o = qa.get(f.q.id);
    return !o || claveDePregunta(o) !== claveDePregunta(f);
  });

  return {
    datosDelCursoCambian: datosDelCurso(a) !== datosDelCurso(b),
    borrarUnidades: a.unidades.map((u) => u.id).filter((x) => !idsNuevos.has(x)),
    escribirUnidades,
    borrarPasos: [...pa.keys()].filter((x) => !pb.has(x)),
    escribirPasos,
    borrarPreguntas: [...qa.keys()].filter((x) => !qb.has(x)),
    escribirPreguntas,
  };
}
