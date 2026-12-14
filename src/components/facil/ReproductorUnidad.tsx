"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "@/styles/curso-player.module.css";
import type { BloqueFacil, PasoFacil } from "@/lib/cursos/vista";
import type { ResultadoCuestionario } from "@/lib/cursos/calificar";

// ---------------------------------------------------------------------------
// Reproductor de una unidad: línea de pasos con progreso, un paso por pantalla (cada paso se arma con bloques
// libres: texto, imagen, video, audio, PDF, archivo, botón, cuestionario y actividad) y barra fija con
// «Paso anterior» / «Continuar». Lo que cambia entre la vista real y la vista previa (guardar el cuestionario,
// terminar la unidad) llega por propiedades.
// ---------------------------------------------------------------------------

type Props = {
  cursoTitulo: string;
  volverHref: string;
  unidadNumero: number;
  unidadesTotal: number;
  unidadTitulo: string;
  unidadId: string;
  pasos: PasoFacil[];
  inicial: number;
  hecha: boolean;
  siguienteHref: string | null;
  anteriorHref: string | null;
  borrador: boolean;
  avisoBorrador?: string; // texto del aviso de vista previa (si no, el de «curso en borrador»)
  conRiel?: boolean; // PRISMA fácil tiene un menú angosto a la izquierda: la barra fija se corre a su lado
  enviar: (pasoId: string, respuestas: Record<string, number>) => Promise<ResultadoCuestionario>;
  completar: () => Promise<void>;
};

const ICO: Record<string, string> = {
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
  audio: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  documento: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 14h8M8 17h5"/>',
  articulo: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  recurso: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  actividad: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11l2 2 4-4M9 17h6"/>',
  cuestionario: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h10"/>',
  bajar: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  atras: '<path d="M15 6l-6 6 6 6"/>',
  sig: '<path d="M9 6l6 6-6 6"/>',
  volver: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
};
function Ico({ k, size = 24 }: { k: string; size?: number }) {
  return <svg className={styles.cpIco} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICO[k] ?? ICO.articulo }} />;
}
const Play = ({ s = 26 }: { s?: number }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" aria-hidden="true">
    <path d="M8 5v14l11-7z" />
  </svg>
);
const Pausa = ({ s = 26 }: { s?: number }) => (
  <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" aria-hidden="true">
    <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
  </svg>
);

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const tamano = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : b > 0 ? `${Math.max(1, Math.round(b / 1024))} KB` : "");

function mezclar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

type De<T extends BloqueFacil["tipo"]> = Extract<BloqueFacil, { tipo: T }>;

/* ---------------- Video (portada con botón; al tocarla se carga el reproductor) ---------------- */
function Video({ b }: { b: De<"video"> }) {
  const [activo, setActivo] = useState(false);
  return (
    <div className={styles.cpBloque}>
      {b.titulo && (
        <div className={styles.cpBloqueTxt}>
          <b>{b.titulo}</b>
        </div>
      )}
      {activo ? (
        <div className={styles.cpVideo}>
          <iframe src={`${b.embed}?autoplay=1&rel=0`} title={b.titulo || "Video"} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      ) : (
        <button type="button" className={styles.cpVideo} onClick={() => setActivo(true)} aria-label={`Reproducir: ${b.titulo || "video"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- miniatura de YouTube */}
          <img src={`https://i.ytimg.com/vi/${b.videoId}/hqdefault.jpg`} alt="" onError={(e) => e.currentTarget.remove()} />
          <span className={styles.cpPlay}>
            <Play s={34} />
          </span>
        </button>
      )}
    </div>
  );
}

/* ---------------- Audio / podcast (disco que gira + onda) ---------------- */
function Audio({ b }: { b: De<"audio"> }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [suena, setSuena] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const frac = dur > 0 ? t / dur : 0;
  const barras = Array.from({ length: 48 }, (_, k) => 20 + Math.abs(Math.sin(k * 0.7)) * 80);

  function alternar() {
    const a = audio.current;
    if (!a) return;
    if (a.paused) void a.play();
    else a.pause();
  }
  function buscar(e: React.MouseEvent<HTMLDivElement>) {
    const a = audio.current;
    if (!a || !dur) return;
    const caja = e.currentTarget.getBoundingClientRect();
    a.currentTime = ((e.clientX - caja.left) / caja.width) * dur;
  }

  return (
    <div className={`${styles.cpPod} ${suena ? styles.cpSonando : ""}`}>
      <div className={styles.cpDisco} aria-hidden="true" />
      <div>
        <span className={styles.cpEyebrow}>Audio</span>
        {b.titulo && <h3 className={styles.cpPodT}>{b.titulo}</h3>}
        <div className={styles.cpOnda} onClick={buscar} role="presentation">
          {barras.map((h, k) => (
            <i key={k} className={k / barras.length < frac ? styles.cpOn : ""} style={{ height: `${h}%`, animationDelay: `${(k % 7) * 0.08}s` }} />
          ))}
        </div>
        <div className={styles.cpPodCtrl}>
          <button type="button" className={styles.cpPlayBtn} onClick={alternar} aria-label={suena ? "Pausar" : "Reproducir"}>
            {suena ? <Pausa /> : <Play />}
          </button>
          <small>
            {reloj(t)} / {dur ? reloj(dur) : "--:--"}
          </small>
        </div>
        <audio
          ref={audio}
          src={b.url}
          preload="metadata"
          onPlay={() => setSuena(true)}
          onPause={() => setSuena(false)}
          onEnded={() => setSuena(false)}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        />
      </div>
    </div>
  );
}

/* ---------------- Cuestionario ---------------- */
type Aprobo = (pasoId: string) => void;

function Quiz({ b, pasoId, enviar, onAprobado, avisar }: { b: De<"quiz">; pasoId: string; enviar: Props["enviar"]; onAprobado: Aprobo; avisar: (m: string) => void }) {
  const [orden, setOrden] = useState(b.preguntas);
  const [qi, setQi] = useState(0);
  const [resp, setResp] = useState<Record<string, number>>({});
  const [resultado, setResultado] = useState<Extract<ResultadoCuestionario, { ok: true }> | null>(null);
  const [repetir, setRepetir] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [usados, setUsados] = useState(b.usados);
  const [aprobado, setAprobado] = useState(b.aprobado);

  const agotados = b.intentos > 0 && !aprobado && usados >= b.intentos;
  const q = orden[qi];
  const ultima = qi === orden.length - 1;
  const respondida = q ? resp[q.id] !== undefined : false;

  async function calificar() {
    setEnviando(true);
    const r = await enviar(pasoId, resp);
    setEnviando(false);
    if (!r.ok) return avisar(r.error);
    setResultado(r);
    setRepetir(false);
    setUsados((n) => n + 1);
    if (r.aprobado) {
      setAprobado(true);
      onAprobado(pasoId);
      avisar("✅ ¡Aprobaste el cuestionario!");
    }
  }
  function reintentar() {
    setQi(0);
    setResp({});
    setResultado(null);
    setRepetir(true);
    if (b.mezclar) setOrden(mezclar(b.preguntas));
  }

  if (resultado) {
    const rev = resultado.revision;
    const sinIntentos = b.intentos > 0 && !resultado.aprobado && usados >= b.intentos;
    return (
      <div className={styles.cpRes}>
        <span className={styles.cpEyebrow}>Tu resultado</span>
        <div className={styles.cpGrande}>{resultado.porcentaje}%</div>
        <b>
          {resultado.correctas} de {resultado.total} correctas
        </b>
        <p>
          {resultado.aprobado
            ? "¡Aprobaste! Ya puedes seguir con el siguiente paso."
            : sinIntentos
              ? `Necesitabas ${b.minimo}% y ya usaste todos tus intentos. Escríbele a quien administra el curso para que te ayude.`
              : `Necesitas ${b.minimo}% para seguir. Repasa el material y vuelve a intentarlo${b.intentos > 0 ? ` (te quedan ${Math.max(0, b.intentos - usados)})` : ": puedes hacerlo las veces que quieras"}.`}
        </p>
        {!resultado.aprobado && !sinIntentos && (
          <button type="button" className={`${styles.cpBtn} ${styles.cpBtnG}`} onClick={reintentar}>
            Intentar de nuevo
          </button>
        )}
        {rev && (
          <ol className={styles.cpRev}>
            {orden.map((p, k) => {
              const r = rev.find((x) => x.id === p.id);
              if (!r) return null;
              const acerto = resp[p.id] === r.correcta;
              return (
                <li key={p.id} className={acerto ? styles.cpRevOk : styles.cpRevMal}>
                  <b>
                    {k + 1}. {p.question}
                  </b>
                  <span>
                    {acerto ? "Respondiste bien: " : "La correcta era: "}
                    {"ABCDEF"[r.correcta]}) {p.options[r.correcta]}
                  </span>
                  {r.explicacion && <small>{r.explicacion}</small>}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    );
  }

  if (aprobado && !repetir) {
    return (
      <div className={styles.cpRes}>
        <span className={styles.cpEyebrow}>Cuestionario aprobado</span>
        {b.mejorNota !== null && <div className={styles.cpGrande}>{b.mejorNota}%</div>}
        <p>Ya aprobaste este cuestionario. Puedes seguir o repetirlo si quieres practicar.</p>
        <button type="button" className={`${styles.cpBtn} ${styles.cpBtnG}`} onClick={reintentar}>
          Repetir el cuestionario
        </button>
      </div>
    );
  }

  if (agotados) {
    return (
      <div className={styles.cpRes}>
        <span className={styles.cpEyebrow}>Sin intentos</span>
        {b.mejorNota !== null && <div className={styles.cpGrande}>{b.mejorNota}%</div>}
        <p>
          Ya usaste los {b.intentos} intentos de este cuestionario y no llegaste al {b.minimo}%. Escríbele a quien administra el curso para que te ayude.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.cpQzTop}>
        <span>
          Pregunta {qi + 1} de {orden.length}
        </span>
        <span className={styles.cpSegs}>
          {orden.map((x, k) => (
            <i key={x.id} style={{ opacity: k <= qi ? 1 : 0.35 }} />
          ))}
        </span>
        <span>Mínimo {b.minimo}%</span>
      </div>
      <h3 className={styles.cpPregunta} id={`qq-${b.id}`}>
        {q.question}
      </h3>
      <div className={styles.cpOps} role="radiogroup" aria-labelledby={`qq-${b.id}`}>
        {q.options.map((o, k) => (
          <button key={k} type="button" role="radio" aria-checked={resp[q.id] === k} className={`${styles.cpOp} ${resp[q.id] === k ? styles.cpSel : ""}`} onClick={() => setResp({ ...resp, [q.id]: k })}>
            <i>{"ABCDEF"[k]}</i>
            {o}
          </button>
        ))}
      </div>
      <div className={styles.cpQzNav}>
        <button type="button" className={`${styles.cpBtn} ${styles.cpBtnG}`} disabled={qi === 0} onClick={() => setQi(qi - 1)}>
          <Ico k="atras" size={20} />
          Pregunta anterior
        </button>
        <button type="button" className={`${styles.cpBtn} ${styles.cpBtnP}`} disabled={!respondida || enviando} onClick={() => (ultima ? calificar() : setQi(qi + 1))}>
          {enviando ? "Calificando…" : ultima ? "Ver resultado" : "Siguiente pregunta"}
          <Ico k="sig" size={20} />
        </button>
      </div>
    </div>
  );
}

/* ---------------- Un bloque ---------------- */
function Bloque({ b, pasoId, enviar, onAprobado, avisar }: { b: BloqueFacil; pasoId: string; enviar: Props["enviar"]; onAprobado: Aprobo; avisar: (m: string) => void }) {
  switch (b.tipo) {
    case "texto":
      return <div className={styles.cpTexto} dangerouslySetInnerHTML={{ __html: b.html }} />;
    case "imagen":
      return (
        <figure className={styles.cpImg}>
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen pública de Supabase Storage */}
          <img src={b.url} alt={b.alt} />
          {b.pie && <figcaption>{b.pie}</figcaption>}
        </figure>
      );
    case "video":
      return <Video b={b} />;
    case "audio":
      return <Audio b={b} />;
    case "pdf":
      return (
        <div className={styles.cpBloque}>
          {b.titulo && (
            <div className={styles.cpBloqueTxt}>
              <b>{b.titulo}</b>
            </div>
          )}
          <div className={styles.cpVisor}>
            <iframe src={b.embed} title={b.titulo || b.nombre || "Presentación"} loading="lazy" />
          </div>
          <div className={styles.cpAcc}>
            <a className={`${styles.cpBtn} ${styles.cpBtnG}`} href={b.abrir} target="_blank" rel="noopener noreferrer">
              <Ico k="ext" size={20} />
              Abrir en otra pestaña
            </a>
            {b.descargar && (
              <a className={`${styles.cpBtn} ${styles.cpBtnG}`} href={b.abrir} download target="_blank" rel="noopener noreferrer">
                <Ico k="bajar" size={20} />
                Descargar
              </a>
            )}
          </div>
        </div>
      );
    case "archivo":
      return (
        <div className={styles.cpArchivo}>
          <span className={styles.cpArchivoIco}>
            <Ico k="recurso" size={26} />
          </span>
          <div>
            <b>{b.nombre || "Archivo"}</b>
            {(b.descripcion || tamano(b.tamano)) && <small>{[b.descripcion, tamano(b.tamano)].filter(Boolean).join(" · ")}</small>}
          </div>
          <a className={`${styles.cpBtn} ${styles.cpBtnP}`} href={b.url} download target="_blank" rel="noopener noreferrer">
            <Ico k="bajar" size={20} />
            Descargar
          </a>
        </div>
      );
    case "boton":
      return (
        <div className={styles.cpAcc}>
          <a className={`${styles.cpBtn} ${styles.cpBtnP}`} href={b.url} {...(b.nueva ? { target: "_blank", rel: "noopener noreferrer" } : { rel: "noopener" })}>
            <Ico k="ext" size={20} />
            {b.texto}
          </a>
        </div>
      );
    case "quiz":
      return <Quiz b={b} pasoId={pasoId} enviar={enviar} onAprobado={onAprobado} avisar={avisar} />;
    case "actividad":
      return (
        <div className={styles.cpArchivo}>
          <span className={styles.cpArchivoIco}>
            <Ico k="actividad" size={26} />
          </span>
          <div>
            <b>{b.titulo}</b>
            <small>{b.texto || "Actividad calificada: entrégala y recibe tu nota."}</small>
          </div>
          <Link className={`${styles.cpBtn} ${styles.cpBtnP}`} href={b.href}>
            Ir a la actividad
            <Ico k="sig" size={20} />
          </Link>
        </div>
      );
  }
}

/* ---------------- Reproductor completo ---------------- */
export function ReproductorUnidad(p: Props) {
  const router = useRouter();
  const n = p.pasos.length;
  const [i, setI] = useState(Math.min(Math.max(p.inicial, 0), Math.max(n - 1, 0)));
  const [alcanzado, setAlcanzado] = useState(p.hecha ? n : Math.min(Math.max(p.inicial, 0), Math.max(n - 1, 0)));
  const [hecha, setHecha] = useState(p.hecha);
  const [aviso, setAviso] = useState("");
  const [aprobados, setAprobados] = useState<Set<string>>(() => new Set(p.pasos.filter((x) => x.quiz && x.aprobado).map((x) => x.id)));
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bloqueado = (k: number) => p.pasos.some((x, j) => j < k && x.quiz && !aprobados.has(x.id));
  const paso = p.pasos[i];

  function avisar(m: string) {
    setAviso(m);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setAviso(""), 2800);
  }
  function ir(k: number) {
    if (k < 0 || k >= n || bloqueado(k)) return;
    setI(k);
    setAlcanzado((a) => Math.max(a, k));
    window.history.replaceState(null, "", `?paso=${k + 1}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function aprobo(pasoId: string) {
    setAprobados((s) => new Set(s).add(pasoId));
    router.refresh();
  }

  if (n === 0) {
    return (
      <div className={`${styles.cp} ${p.conRiel ? styles.cpRiel : ""}`}>
        <Link className={styles.cpVolver} href={p.volverHref}>
          <Ico k="volver" size={22} />
          {p.cursoTitulo}
        </Link>
        <header className={styles.cpCab}>
          <div>
            <span className={styles.cpEyebrow}>
              Unidad {p.unidadNumero} de {p.unidadesTotal}
            </span>
            <h1>{p.unidadTitulo}</h1>
          </div>
        </header>
        <p className={styles.cpVacio}>Esta unidad todavía no tiene contenido. Vuelve pronto.</p>
      </div>
    );
  }

  const esUltimo = i === n - 1;
  const pendienteQuiz = paso.quiz && !aprobados.has(paso.id);

  async function siguiente() {
    if (!esUltimo) return ir(i + 1);
    // último paso: terminar la unidad
    if (hecha) {
      router.push(p.siguienteHref ?? p.volverHref);
      return;
    }
    await p.completar();
    setHecha(true);
    setAlcanzado(n);
    avisar(`🎉 ¡Terminaste la unidad ${p.unidadNumero}!`);
    router.refresh();
  }
  function anterior() {
    if (i > 0) return ir(i - 1);
    if (p.anteriorHref) router.push(p.anteriorHref);
  }

  const textoSig = esUltimo ? (hecha ? (p.siguienteHref ? "Siguiente unidad" : "Volver al curso") : "Terminar unidad") : "Continuar";
  const textoAnt = i === 0 && p.anteriorHref ? "Unidad anterior" : "Paso anterior";
  const anteriorDeshabilitado = i === 0 && !p.anteriorHref;

  // ---- progreso ----
  const hechos = hecha ? n : Math.min(alcanzado, n);
  const pct = Math.round((hechos / n) * 100);
  const C = 2 * Math.PI * 40;
  const lleno = n > 1 ? alcanzado / (n - 1) : 0;
  const estadoPaso = (k: number) => (k === i ? "act" : bloqueado(k) ? "bloq" : hecha || k < alcanzado ? "hecho" : "");

  return (
    <div className={`${styles.cp} ${p.conRiel ? styles.cpRiel : ""}`} style={{ ["--n" as string]: n }}>
      <Link className={styles.cpVolver} href={p.volverHref}>
        <Ico k="volver" size={22} />
        {p.cursoTitulo}
      </Link>
      {p.borrador && <p className={styles.cpAviso}>{p.avisoBorrador ?? "Vista previa: este curso está en borrador y las personas todavía no lo ven."}</p>}

      <header className={styles.cpCab}>
        <div>
          <span className={styles.cpEyebrow}>
            Unidad {p.unidadNumero} de {p.unidadesTotal} · Paso {i + 1} de {n}
          </span>
          <h1>{p.unidadTitulo}</h1>
        </div>
        <div className={styles.cpAnillo} aria-hidden="true">
          <svg viewBox="0 0 96 96">
            <circle className={styles.cpAnilloF} cx="48" cy="48" r="40" />
            <circle className={styles.cpAnilloV} cx="48" cy="48" r="40" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} />
          </svg>
          <b>
            {pct}%<small>UNIDAD</small>
          </b>
        </div>
      </header>

      <ol className={styles.cpRuta} aria-label="Pasos de la unidad">
        <span className={styles.cpRutaLleno} style={{ width: `calc((100% - 100% / ${n}) * ${lleno})` }} />
        {p.pasos.map((x, k) => {
          const e = estadoPaso(k);
          return (
            <li key={x.id}>
              <button
                type="button"
                className={e === "act" ? styles.cpAct : e === "hecho" ? styles.cpHecho : e === "bloq" ? styles.cpBloq : ""}
                disabled={e === "bloq"}
                onClick={() => ir(k)}
                aria-current={e === "act" ? "step" : undefined}
                title={e === "bloq" ? "Aprueba el cuestionario para ver este paso" : undefined}
              >
                <span className={styles.cpNodo}>{e === "hecho" ? <Ico k="check" size={22} /> : e === "bloq" ? <Ico k="lock" size={22} /> : e === "act" ? <Ico k={x.icono} size={22} /> : k + 1}</span>
                <span>{x.titulo}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <section aria-live="polite">
        <div className={styles.cpPaso} key={paso.id}>
          <div className={styles.cpPasoCab}>
            <span className={styles.cpPasoIco}>
              <Ico k={paso.icono} size={28} />
            </span>
            <div>
              <span>Paso {i + 1}</span>
              <h2>{paso.titulo}</h2>
            </div>
          </div>
          <div className={styles.cpLienzo}>
            {paso.bloques.map((b) => (
              <Bloque key={b.id} b={b} pasoId={paso.id} enviar={p.enviar} onAprobado={aprobo} avisar={avisar} />
            ))}
          </div>
        </div>
      </section>

      <div className={styles.cpNav}>
        <button type="button" className={`${styles.cpBtn} ${styles.cpBtnG}`} onClick={anterior} disabled={anteriorDeshabilitado}>
          <Ico k="atras" size={20} />
          {textoAnt}
        </button>
        <button type="button" className={`${styles.cpBtn} ${styles.cpBtnP}`} onClick={siguiente} disabled={pendienteQuiz} title={pendienteQuiz ? "Aprueba el cuestionario para continuar" : undefined}>
          {textoSig}
          <Ico k="sig" size={20} />
        </button>
      </div>
      <div className={`${styles.cpToast} ${aviso ? styles.cpOn : ""}`} role="status">
        {aviso}
      </div>
    </div>
  );
}
