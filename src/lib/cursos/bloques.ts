import { urlSegura } from "./recursos";
import { getYoutubeVideoId } from "@/lib/youtube";

// ---------------------------------------------------------------------------
// Un curso se arma con secciones (unidades), cada sección con pasos y cada paso con bloques libres.
// Todo lo de este archivo es puro (sin base de datos): sirve igual en el navegador y en el servidor.
// ---------------------------------------------------------------------------

export type PreguntaDoc = { id: string; question: string; options: string[]; correctIndex: number; explanation: string };
export type AjustesQuiz = { minimo: number; intentos: number; mezclar: boolean; mostrar: boolean };

export type BloqueDoc =
  | { id: string; tipo: "texto"; html: string }
  | { id: string; tipo: "imagen"; url: string; alt: string; pie: string }
  | { id: string; tipo: "video"; url: string; titulo: string }
  | { id: string; tipo: "audio"; url: string; titulo: string }
  | { id: string; tipo: "pdf"; url: string; nombre: string; tamano: number; titulo: string; descargar: boolean }
  | { id: string; tipo: "archivo"; url: string; nombre: string; tamano: number; descripcion: string }
  | { id: string; tipo: "boton"; texto: string; url: string; nueva: boolean }
  | ({ id: string; tipo: "quiz"; preguntas: PreguntaDoc[] } & AjustesQuiz)
  | { id: string; tipo: "actividad"; actividadId: string | null; texto: string };

export type TipoBloque = BloqueDoc["tipo"];
export type PasoDoc = { id: string; title: string; bloques: BloqueDoc[] };

export const NOTA_QUIZ_PREDETERMINADA = 80;
export const MIN_OPCIONES = 2;
export const MAX_OPCIONES = 6;
export const LETRAS = ["A", "B", "C", "D", "E", "F"] as const;
export const MAX_PASOS_POR_SECCION = 60;
export const MAX_BLOQUES_POR_PASO = 60;
export const MAX_PREGUNTAS_POR_QUIZ = 100;

export const BLOQUES_INFO: { tipo: TipoBloque; nombre: string; ayuda: string }[] = [
  { tipo: "texto", nombre: "Texto", ayuda: "Párrafos, títulos y listas" },
  { tipo: "imagen", nombre: "Imagen", ayuda: "JPG, PNG o WebP" },
  { tipo: "video", nombre: "Video de YouTube", ayuda: "Pega el enlace del video" },
  { tipo: "audio", nombre: "Audio o podcast", ayuda: "MP3 o M4A" },
  { tipo: "pdf", nombre: "Presentación PDF", ayuda: "Se ve dentro del paso" },
  { tipo: "archivo", nombre: "Archivo descargable", ayuda: "PDF, Word, Excel…" },
  { tipo: "boton", nombre: "Botón con enlace", ayuda: "Lleva a otra página" },
  { tipo: "quiz", nombre: "Quiz", ayuda: "Preguntas de opción múltiple" },
  { tipo: "actividad", nombre: "Actividad calificada", ayuda: "Entrega con rúbrica y nota" },
];

export const nombreBloque = (t: TipoBloque) => BLOQUES_INFO.find((b) => b.tipo === t)?.nombre ?? t;

// ---------- cómo nace cada cosa ----------
export const AJUSTES_QUIZ: AjustesQuiz = { minimo: NOTA_QUIZ_PREDETERMINADA, intentos: 0, mezclar: false, mostrar: false };

export function preguntaNueva(id: string): PreguntaDoc {
  return { id, question: "", options: ["", ""], correctIndex: 0, explanation: "" };
}

export function bloqueNuevo(tipo: TipoBloque, id: string, idPregunta: () => string): BloqueDoc {
  switch (tipo) {
    case "texto":
      return { id, tipo, html: "" };
    case "imagen":
      return { id, tipo, url: "", alt: "", pie: "" };
    case "video":
      return { id, tipo, url: "", titulo: "" };
    case "audio":
      return { id, tipo, url: "", titulo: "" };
    case "pdf":
      return { id, tipo, url: "", nombre: "", tamano: 0, titulo: "", descargar: false };
    case "archivo":
      return { id, tipo, url: "", nombre: "", tamano: 0, descripcion: "" };
    case "boton":
      return { id, tipo, texto: "", url: "", nueva: true };
    case "quiz":
      return { id, tipo, ...AJUSTES_QUIZ, preguntas: [preguntaNueva(idPregunta())] };
    case "actividad":
      return { id, tipo, actividadId: null, texto: "" };
  }
}

export type NombrePlantilla = "video-pdf" | "video-quiz" | "lectura-imagen";
export const PLANTILLAS: { nombre: NombrePlantilla; titulo: string; tipos: TipoBloque[] }[] = [
  { nombre: "video-pdf", titulo: "Video + PDF", tipos: ["video", "pdf"] },
  { nombre: "video-quiz", titulo: "Video + quiz", tipos: ["video", "quiz"] },
  { nombre: "lectura-imagen", titulo: "Lectura con imagen", tipos: ["texto", "imagen"] },
];

export function pasoNuevo(id: string, titulo: string, bloques: BloqueDoc[] = []): PasoDoc {
  return { id, title: titulo, bloques };
}

// ---------- ayudas para mostrar un paso ----------
export type TipoPaso = "Evaluación" | "Video" | "Audio" | "Presentación" | "Recurso" | "Actividad" | "Artículo";

export function tipoDeTipos(tipos: TipoBloque[]): TipoPaso {
  const hay = (t: TipoBloque) => tipos.includes(t);
  if (hay("quiz")) return "Evaluación";
  if (hay("video")) return "Video";
  if (hay("audio")) return "Audio";
  if (hay("pdf")) return "Presentación";
  if (hay("archivo")) return "Recurso";
  if (hay("actividad")) return "Actividad";
  return "Artículo";
}

export const tipoDePaso = (p: PasoDoc): TipoPaso => tipoDeTipos(p.bloques.map((b) => b.tipo));

// Clave del icono de cada tipo de paso (la usan la portada del curso y el reproductor).
export const ICONO_DE_PASO: Record<TipoPaso, string> = {
  Evaluación: "cuestionario",
  Video: "video",
  Audio: "audio",
  Presentación: "documento",
  Recurso: "recurso",
  Actividad: "actividad",
  Artículo: "articulo",
};

export const cuentaBloques = (n: number) => `${n} ${n === 1 ? "bloque" : "bloques"}`;

// ---------- cuestionario ----------
export function preguntaCompleta(q: PreguntaDoc): boolean {
  const opciones = q.options;
  return (
    q.question.trim() !== "" &&
    opciones.length >= MIN_OPCIONES &&
    opciones.length <= MAX_OPCIONES &&
    opciones.every((o) => o.trim() !== "") &&
    Number.isInteger(q.correctIndex) &&
    q.correctIndex >= 0 &&
    q.correctIndex < opciones.length
  );
}

const OPCION = /^(\*?)\s*\(?([A-Fa-f])\s*[).:\-–]\s*(.+)$/;
const RESPUESTA = /^(?:respuesta(?:\s+correcta)?|correcta|rta|clave)\s*[:\-–]?\s*\(?([A-Fa-f])\b/i;
const EXPLICACION = /^explicaci[oó]n\s*[:\-–]\s*(.+)$/i;
const NUMERO = /^\s*(?:pregunta\s*)?\d+\s*[.):\-–]\s*/i;

export type PreguntaLeida = { question: string; options: string[]; correctIndex: number; explanation: string };

// Lee preguntas pegadas desde un documento:
//   1. ¿Texto de la pregunta?
//   a) opción
//   b) opción correcta *        (o una línea «Respuesta: b»)
//   c) opción
//   Explicación: texto opcional
export function leerPreguntas(texto: string): { preguntas: PreguntaLeida[]; errores: string[] } {
  type Actual = { q: string[]; ops: string[]; ok: number | null; exp: string };
  const preguntas: PreguntaLeida[] = [];
  const errores: string[] = [];
  let a: Actual = { q: [], ops: [], ok: null, exp: "" };

  const vacia = (x: Actual) => x.q.length === 0 && x.ops.length === 0 && x.ok === null;

  function cerrar() {
    if (vacia(a)) return;
    const n = preguntas.length + errores.length + 1;
    const pregunta = a.q.join(" ").trim();
    const ops = a.ops.map((o) => o.trim());
    if (!pregunta) errores.push(`Pregunta ${n}: falta el texto de la pregunta.`);
    else if (ops.length < MIN_OPCIONES) errores.push(`Pregunta ${n} («${pregunta.slice(0, 40)}»): necesita al menos 2 opciones (a, b…).`);
    else if (ops.length > MAX_OPCIONES) errores.push(`Pregunta ${n} («${pregunta.slice(0, 40)}»): tiene más de ${MAX_OPCIONES} opciones.`);
    else if (a.ok === null || a.ok >= ops.length) errores.push(`Pregunta ${n} («${pregunta.slice(0, 40)}»): falta marcar la correcta (con * al final o con «Respuesta: b»).`);
    else preguntas.push({ question: pregunta, options: ops, correctIndex: a.ok, explanation: a.exp.trim() });
    a = { q: [], ops: [], ok: null, exp: "" };
  }

  for (const cruda of texto.replace(/\r/g, "").split("\n")) {
    const linea = cruda.trim();
    if (!linea) continue;

    const r = linea.match(RESPUESTA);
    if (r) {
      a.ok = "ABCDEF".indexOf(r[1].toUpperCase());
      continue;
    }
    const e = linea.match(EXPLICACION);
    if (e && (a.ops.length > 0 || a.ok !== null)) {
      a.exp = e[1];
      continue;
    }
    const o = linea.match(OPCION);
    if (o && a.q.length > 0) {
      let t = o[3];
      let correcta = o[1] === "*";
      if (/\s\*$/.test(t) || /\*$/.test(t)) {
        t = t.replace(/\s*\*$/, "");
        correcta = true;
      }
      // Las opciones deben ir en orden (a, b, c…): si la letra no es la que sigue, se toma como texto de la pregunta.
      if ("ABCDEF".indexOf(o[2].toUpperCase()) === a.ops.length) {
        if (correcta) a.ok = a.ops.length;
        a.ops.push(t);
        continue;
      }
    }
    // Una línea nueva después de las opciones o de la respuesta empieza otra pregunta.
    if (a.ok !== null || a.ops.length > 0) cerrar();
    a.q.push(a.q.length === 0 ? linea.replace(NUMERO, "") : linea);
  }
  cerrar();
  return { preguntas, errores };
}

// ---------- direcciones ----------
const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

// ¿Es un archivo subido por la administración al almacenamiento propio (bucket público «cursos»)?
export function esArchivoDelCurso(url: string): boolean {
  try {
    const u = new URL(url);
    return !!SUPABASE && u.protocol === "https:" && u.hostname === new URL(SUPABASE).hostname && u.pathname.startsWith("/storage/v1/object/public/cursos/");
  } catch {
    return false;
  }
}

export function esDriveODocs(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (u.hostname === "drive.google.com" || u.hostname === "docs.google.com");
  } catch {
    return false;
  }
}

export const esYoutube = (url: string) => getYoutubeVideoId(url) !== null;

// ---------- lectura segura de bloques ----------
// Los bloques vienen de la base o del borrador: nunca se confía a ciegas. Lo que no tenga la forma esperada se descarta.
// En modo estricto (lo que ven las personas) también se descartan los bloques con direcciones no válidas.
type Opciones = { estricto: boolean; limpiarHtml?: (html: string) => string };

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(v)) || 0));
const ID = /^[0-9a-f-]{36}$/i;

export function leerPregunta(raw: unknown): PreguntaDoc | null {
  const q = raw as Partial<PreguntaDoc> | null;
  if (!q || typeof q !== "object" || typeof q.id !== "string" || !ID.test(q.id)) return null;
  const options = (Array.isArray(q.options) ? q.options : []).slice(0, MAX_OPCIONES).map((o) => txt(o, 600));
  const idx = Number(q.correctIndex);
  return { id: q.id, question: txt(q.question, 4000), options, correctIndex: Number.isInteger(idx) && idx >= -1 && idx < MAX_OPCIONES ? idx : -1, explanation: txt(q.explanation, 2000) };
}

export function leerBloque(raw: unknown, o: Opciones): BloqueDoc | null {
  const b = raw as Record<string, unknown> | null;
  if (!b || typeof b !== "object" || typeof b.id !== "string" || !ID.test(b.id)) return null;
  const id = b.id;
  const url = (v: unknown) => {
    const s = txt(v, 1000);
    return o.estricto ? (s ? urlSegura(s) ?? "" : "") : s;
  };

  switch (b.tipo) {
    case "texto": {
      const bruto = typeof b.html === "string" ? b.html.slice(0, 60000) : "";
      return { id, tipo: "texto", html: o.limpiarHtml ? o.limpiarHtml(bruto) : bruto };
    }
    case "imagen": {
      const u = url(b.url);
      if (o.estricto && !esArchivoDelCurso(u)) return null;
      return { id, tipo: "imagen", url: u, alt: txt(b.alt, 300), pie: txt(b.pie, 300) };
    }
    case "video": {
      const u = url(b.url);
      if (o.estricto && !esYoutube(u)) return null;
      return { id, tipo: "video", url: u, titulo: txt(b.titulo, 300) };
    }
    case "audio": {
      const u = url(b.url);
      if (o.estricto && !esArchivoDelCurso(u)) return null;
      return { id, tipo: "audio", url: u, titulo: txt(b.titulo, 300) };
    }
    case "pdf": {
      const u = url(b.url);
      if (o.estricto && !esArchivoDelCurso(u) && !esDriveODocs(u)) return null;
      return { id, tipo: "pdf", url: u, nombre: txt(b.nombre, 300), tamano: num(b.tamano, 1e9), titulo: txt(b.titulo, 300), descargar: b.descargar === true };
    }
    case "archivo": {
      const u = url(b.url);
      if (o.estricto && !esArchivoDelCurso(u)) return null;
      return { id, tipo: "archivo", url: u, nombre: txt(b.nombre, 300), tamano: num(b.tamano, 1e9), descripcion: txt(b.descripcion, 600) };
    }
    case "boton": {
      const u = url(b.url);
      if (o.estricto && (!u || !txt(b.texto, 100))) return null;
      return { id, tipo: "boton", texto: txt(b.texto, 100), url: u, nueva: b.nueva !== false };
    }
    case "quiz": {
      const preguntas = (Array.isArray(b.preguntas) ? b.preguntas : []).slice(0, MAX_PREGUNTAS_POR_QUIZ).flatMap((q) => leerPregunta(q) ?? []);
      const intentos = Number(b.intentos);
      return {
        id,
        tipo: "quiz",
        minimo: Math.max(1, Math.min(100, Math.round(Number(b.minimo)) || NOTA_QUIZ_PREDETERMINADA)),
        intentos: [0, 1, 2, 3].includes(intentos) ? intentos : 0,
        mezclar: b.mezclar === true,
        mostrar: b.mostrar === true,
        preguntas,
      };
    }
    case "actividad": {
      const a = typeof b.actividadId === "string" && ID.test(b.actividadId) ? b.actividadId : null;
      if (o.estricto && !a) return null;
      return { id, tipo: "actividad", actividadId: a, texto: txt(b.texto, 600) };
    }
    default:
      return null;
  }
}

export function leerBloques(raw: unknown, o: Opciones): BloqueDoc[] {
  const vistos = new Set<string>();
  return (Array.isArray(raw) ? raw : []).slice(0, MAX_BLOQUES_POR_PASO).flatMap((x) => {
    const b = leerBloque(x, o);
    if (!b || vistos.has(b.id)) return [];
    vistos.add(b.id);
    return [b];
  });
}

// Un bloque de texto sin letras no se muestra.
export function sinEtiquetas(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Qué falta para poder publicar un paso (null si está bien). Se usa en el panel y al publicar.
export function problemaDelPaso(p: PasoDoc): string | null {
  if (!p.title.trim()) return "Falta el nombre de un paso.";
  const nombre = `«${p.title.trim()}»`;
  if (p.bloques.filter((b) => b.tipo === "quiz").length > 1) return `El paso ${nombre} tiene más de un cuestionario (solo se permite uno por paso).`;
  for (const [i, b] of p.bloques.entries()) {
    const donde = `En el paso ${nombre}, bloque ${i + 1}`;
    switch (b.tipo) {
      case "video":
        if (!esYoutube(b.url)) return `${donde}: el video debe ser un enlace de YouTube.`;
        break;
      case "imagen":
        if (!esArchivoDelCurso(b.url)) return `${donde}: falta subir la imagen.`;
        break;
      case "audio":
        if (!esArchivoDelCurso(b.url)) return `${donde}: falta subir el audio.`;
        break;
      case "pdf":
        if (!esArchivoDelCurso(b.url) && !esDriveODocs(b.url)) return `${donde}: falta subir el PDF (o pegar su enlace de Drive).`;
        break;
      case "archivo":
        if (!esArchivoDelCurso(b.url)) return `${donde}: falta subir el archivo.`;
        break;
      case "boton":
        if (!b.texto.trim()) return `${donde}: escribe el texto del botón.`;
        if (!urlSegura(b.url)) return `${donde}: el enlace del botón debe empezar con https://`;
        break;
      case "actividad":
        if (!b.actividadId) return `${donde}: elige cuál actividad va aquí.`;
        break;
      case "quiz": {
        if (b.preguntas.length === 0) return `${donde}: el cuestionario no tiene preguntas.`;
        const mala = b.preguntas.findIndex((q) => !preguntaCompleta(q));
        if (mala >= 0) return `${donde}: la pregunta ${mala + 1} está incompleta (texto, opciones y la respuesta correcta marcada).`;
        break;
      }
      default:
        break;
    }
  }
  return null;
}

// ¿Tiene algo que mostrar? (un paso sin bloques con contenido no aparece para las personas)
export function bloqueTieneContenido(b: BloqueDoc): boolean {
  switch (b.tipo) {
    case "texto":
      return sinEtiquetas(b.html) !== "";
    case "quiz":
      return b.preguntas.length > 0;
    case "actividad":
      return !!b.actividadId;
    case "boton":
      return !!b.url && !!b.texto;
    default:
      return !!b.url;
  }
}
