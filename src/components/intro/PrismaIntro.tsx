"use client";

/**
 * Animación de bienvenida de PRISMA (símbolo S facetado + letras PRISMA y "BY PENSER"), con sonido.
 * Se muestra una vez por sesión del navegador; para verla de nuevo añade ?intro a la URL.
 *
 * Los navegadores solo dejan sonar sin un toque previo a quien ya usa el sitio con sonido. Por eso:
 *  - se prueba en silencio si el navegador deja sonar; si deja, la bienvenida empieza sola con su sonido;
 *  - si no deja, antes aparece una pantalla con el botón «Haz clic para entrar» (ese clic permite el sonido);
 *  - quien ya eligió silencio la ve directo y muda;
 *  - abajo a la derecha hay un botón de altavoz para silenciar o activar el sonido.
 * No hay botón de saltar: dura unos 6,6 s y entra sola (2,6 s con «reducir movimiento»).
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Montserrat } from "next/font/google";
import "./prisma-intro.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["300", "400"],
});

const CLAVE = "prisma-intro";
const CLAVE_SILENCIO = "prisma-intro-silencio";
const SONIDO = "/brand/prisma-intro.mp3";
// El golpe del audio cae a ~0,9 s; el destello del símbolo, a ~1,6 s: se retrasa el audio para que coincidan.
const RETRASO_SONIDO_MS = 700;
type Fase = "probando" | "puerta" | "jugando" | "saliendo" | "oculta";
const DURACION = 6600; // ms antes de entrar sola
const INICIO_ENCAJE = 2950; // cuándo el símbolo se encoge y entra en su lugar del logo

const DIMENSIONES: [string, string][] = [
  ["Inclusión digital", "#aebd52"],
  ["Salud mental", "#9fd3c9"],
  ["Conexión social", "#ffb48a"],
  ["Tiempo libre", "#e8c95a"],
  ["Estimulación cognitiva", "#b8a4e3"],
  ["Educación continua", "#7fb7e6"],
  ["Interculturalidad", "#e39bb6"],
  ["Bienestar físico", "#8fd18a"],
  ["Seguridad digital", "#ff8a74"],
  ["Participación activa", "#d9c7a0"],
];

// Las 8 facetas del símbolo (triángulos) y desde dónde vuela cada una
const FACETAS: { puntos: string; dx: number; dy: number; r: number }[] = [
  { puntos: "80.4,3.9 120.0,85.3 3.1,136.8", dx: -140, dy: -100, r: -35 },
  { puntos: "78.1,5.2 236.7,4.2 117.7,86.6", dx: 120, dy: -160, r: 30 },
  { puntos: "2.7,135.1 119.6,83.6 121.2,173.2", dx: -180, dy: 0, r: 50 },
  { puntos: "2.7,133.4 121.1,171.5 123.7,262.1", dx: -160, dy: 80, r: -40 },
  { puntos: "117.4,82.9 233.2,209.1 118.9,172.5", dx: 180, dy: -60, r: -45 },
  { puntos: "118.9,170.8 233.2,207.3 121.4,261.4", dx: 160, dy: 40, r: 40 },
  { puntos: "121.0,259.7 232.7,205.6 164.8,347.2", dx: 140, dy: 160, r: -30 },
  { puntos: "123.2,258.3 167.0,345.8 4.8,348.4", dx: -120, dy: 180, r: 35 },
];

const v = (o: Record<string, string | number>) => o as CSSProperties;

// Si ya se vio en esta sesión, la oculta antes del primer pintado
const SCRIPT_OCULTAR = `(function(){try{var f=/[?&]intro\\b/.test(location.search);if(!f&&sessionStorage.getItem('${CLAVE}')==='1'){var e=document.getElementById('intro');if(e)e.style.display='none';}}catch(_){}})();`;

export function PrismaIntro({ nombre }: { nombre?: string | null }) {
  // Igual en servidor y navegador (negro mientras se decide); el script en línea la oculta antes de pintar si ya se vio.
  const [fase, setFase] = useState<Fase>("probando");
  const [saludo, setSaludo] = useState("Tu bienestar empieza aquí");
  const [silencio, setSilencio] = useState(false);
  const [bloqueado, setBloqueado] = useState(false); // el navegador no dejó sonar: corre en mudo hasta el primer toque
  const [reducido, setReducido] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const silencioInicial = useRef(false);
  const bloqueadoRef = useRef(false);

  const marcarBloqueado = (valor: boolean) => {
    bloqueadoRef.current = valor;
    setBloqueado(valor);
  };

  // Decide cómo empezar: ya vista → nada; silencio elegido → directo; si no, se prueba si el navegador deja sonar.
  useEffect(() => {
    let vista = false;
    let mudo = false;
    try {
      vista = sessionStorage.getItem(CLAVE) === "1";
      mudo = localStorage.getItem(CLAVE_SILENCIO) === "1";
    } catch {}
    const forzar = /[?&]intro\b/.test(window.location.search);
    if (vista && !forzar) {
      // El almacenamiento del navegador solo se puede leer aquí (no en el servidor): por eso se decide dentro del efecto.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFase("oculta");
      return;
    }
    setReducido(!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    if (nombre) {
      const h = new Date().getHours();
      const parte = h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
      setSaludo(`${parte}, ${nombre}. Tu bienestar empieza aquí`);
    }
    if (mudo) {
      silencioInicial.current = true;
      setSilencio(true);
      setFase("jugando");
      return;
    }
    let activo = true;
    const pista = new Audio(SONIDO);
    pista.volume = 0;
    const terminar = (permitido: boolean) => {
      if (!activo) return;
      pista.pause();
      pista.currentTime = 0;
      pista.volume = 1;
      setFase(permitido ? "jugando" : "puerta");
    };
    const intento = pista.play();
    if (!intento) terminar(true);
    else intento.then(() => terminar(true), () => terminar(false));
    return () => {
      activo = false;
      pista.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // La página no se desplaza mientras se ve la pantalla de entrada o la animación.
  const visible = fase !== "oculta";
  useEffect(() => {
    if (!visible) return;
    const previo = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previo;
    };
  }, [visible]);

  const entrar = () => setFase("jugando");

  // Mientras corre la animación: encaje del símbolo, sonido y salida automática.
  const activa = fase === "jugando";
  useEffect(() => {
    if (!activa) return;
    const intro = raiz.current;
    if (!intro) return;
    try {
      sessionStorage.setItem(CLAVE, "1");
    } catch {}

    const dur = reducido ? 2600 : DURACION;
    const stage = intro.querySelector<HTMLElement>("#introStage")!;
    const simbolo = intro.querySelector<SVGSVGElement & { __k?: number }>("#introS")!;
    const halo = intro.querySelector<HTMLElement>("#introHalo")!;
    const hueco = intro.querySelector<SVGRectElement>("#introSlot")!;
    const anims: Animation[] = [];

    // Coloca el escenario sobre el hueco de la S en el logo y calcula cuánto encoger el símbolo
    const medir = () => {
      const r = hueco.getBoundingClientRect();
      const base = intro.getBoundingClientRect();
      stage.style.left = r.left - base.left + r.width / 2 + "px";
      stage.style.top = r.top - base.top + r.height / 2 + "px";
      const alto = simbolo.getBoundingClientRect().height / (simbolo.__k || 1);
      return alto ? r.height / alto : 1;
    };
    const encajar = (conAnimacion: boolean) => {
      const k = medir();
      simbolo.__k = k;
      const fin = `scale(${k})`;
      if (!conAnimacion || !simbolo.animate) {
        simbolo.style.transform = fin;
        halo.style.transform = `scale(${k * 1.5})`;
        return;
      }
      const opciones: KeyframeAnimationOptions = { duration: 950, delay: INICIO_ENCAJE, easing: "cubic-bezier(.65,0,.25,1)", fill: "forwards" };
      anims.push(simbolo.animate([{ transform: "scale(1)" }, { transform: fin }], opciones));
      anims.push(halo.animate([{ transform: "scale(1)", opacity: 1 }, { transform: `scale(${k * 1.5})`, opacity: 0.7 }], opciones));
    };
    const alRedimensionar = () => {
      const k = medir();
      simbolo.__k = k;
      anims.forEach((a, n) => {
        try {
          (a.effect as KeyframeEffect).setKeyframes(
            n === 0
              ? [{ transform: "scale(1)" }, { transform: `scale(${k})` }]
              : [{ transform: "scale(1)", opacity: 1 }, { transform: `scale(${k * 1.5})`, opacity: 0.7 }],
          );
        } catch {}
      });
      if (!anims.length) encajar(false);
    };
    encajar(!reducido);
    window.addEventListener("resize", alRedimensionar);

    // Sonido: Si el navegador no deja sonar, corre en mudo
    // (eso siempre se permite) y el primer toque o tecla le quita el mudo.
    const pista = new Audio(SONIDO);
    pista.muted = silencioInicial.current;
    audio.current = pista;
    const iniciarSonido = setTimeout(() => {
      const reproducir = pista.play();
      if (!reproducir) return;
      reproducir.catch(() => {
        if (audio.current !== pista) return;
        pista.muted = true;
        pista.play()?.catch(() => undefined);
        if (!silencioInicial.current) marcarBloqueado(true);
      });
    }, reducido ? 0 : RETRASO_SONIDO_MS);
    const alToque = (e: Event) => {
      if (!bloqueadoRef.current || !audio.current) return;
      // El botón del altavoz hace lo suyo (activa el sonido); cualquier otro toque o tecla también lo activa.
      if (e.target instanceof Element && e.target.closest(".intro__mute")) return;
      audio.current.muted = false;
      audio.current.play()?.catch(() => undefined);
      marcarBloqueado(false);
    };
    document.addEventListener("pointerdown", alToque);
    document.addEventListener("keydown", alToque);

    const salir = setTimeout(() => setFase("saliendo"), dur);

    return () => {
      clearTimeout(iniciarSonido);
      clearTimeout(salir);
      window.removeEventListener("resize", alRedimensionar);
      document.removeEventListener("pointerdown", alToque);
      document.removeEventListener("keydown", alToque);
      anims.forEach((a) => a.cancel());
    };
  }, [activa, reducido]);

  // Al salir: la pantalla se desvanece y luego se quita; el sonido se apaga suave si aún suena.
  useEffect(() => {
    if (fase !== "saliendo") return;
    const pista = audio.current;
    let bajada: ReturnType<typeof setInterval> | undefined;
    if (pista && !pista.ended) {
      bajada = setInterval(() => {
        pista.volume = Math.max(0, pista.volume - 0.15);
      }, 60);
    }
    const quitar = setTimeout(() => {
      pista?.pause();
      audio.current = null;
      setFase("oculta");
    }, 850);
    return () => {
      clearTimeout(quitar);
      if (bajada) clearInterval(bajada);
    };
  }, [fase]);

  const alternarSonido = () => {
    // Si el navegador lo había bloqueado, el primer toque al altavoz lo activa (no lo silencia).
    if (bloqueadoRef.current && audio.current) {
      audio.current.muted = false;
      audio.current.play()?.catch(() => undefined);
      marcarBloqueado(false);
      return;
    }
    const siguiente = !silencio;
    setSilencio(siguiente);
    silencioInicial.current = siguiente;
    if (audio.current) audio.current.muted = siguiente;
    try {
      localStorage.setItem(CLAVE_SILENCIO, siguiente ? "1" : "0");
    } catch {}
  };

  if (fase === "oculta") return null;

  const apagado = silencio || bloqueado;
  const corriendo = fase === "jugando" || fase === "saliendo";
  const clases = ["intro", montserrat.variable, fase === "saliendo" ? "sale" : "", fase === "puerta" ? "intro--puerta" : "", reducido ? "intro--quieto" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <div
        ref={raiz}
        id="intro"
        className={clases}
        style={corriendo ? v({ "--dur": `${reducido ? 2600 : DURACION}ms` }) : undefined}
        role="dialog"
        aria-modal="true"
        aria-label="Bienvenida a PRISMA by PENSER"
        onClick={fase === "puerta" ? entrar : undefined}
        suppressHydrationWarning
      >
        {/* Símbolo S oficial, reutilizado por las facetas y la versión entera */}
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
          <defs>
            <image id="prismaS" width="240" height="352" href="/brand/prisma-s.webp" />
          </defs>
        </svg>

        {fase === "puerta" && (
          <div className="intro__puerta">
            <span className="intro__puerta-s" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/prisma-s.webp" alt="" />
            </span>
            <button type="button" className="intro__puerta-btn" onClick={entrar} autoFocus>
              <span className="intro__onda" aria-hidden="true" />
              <span className="intro__onda intro__onda--2" aria-hidden="true" />
              Haz clic para entrar
            </button>
            <p className="intro__puerta-nota">Esta bienvenida tiene sonido</p>
          </div>
        )}

        {corriendo && (
          <>


        <div className="intro__escena">
          <svg className="intro__logo" id="introLogo" viewBox="0 0 844 256" role="img" aria-label="PRISMA by PENSER">
            <text className="letra izq" x="75" y="170" style={v({ "--i": 2, "--k": 0, "--c": "#aebd52" })}>P</text>
            <text className="letra izq" x="205" y="170" style={v({ "--i": 1, "--k": 1, "--c": "#9fd3c9" })}>R</text>
            <text className="letra izq" x="306" y="170" style={v({ "--i": 0, "--k": 2, "--c": "#ffb48a" })}>I</text>
            <rect id="introSlot" x="362" y="20" width="116" height="168" fill="none" />
            <text className="letra der" x="582" y="170" style={v({ "--i": 0, "--k": 4, "--c": "#b8a4e3" })}>M</text>
            <text className="letra der" x="757" y="170" style={v({ "--i": 1, "--k": 5, "--c": "#7fb7e6" })}>A</text>
            <line className="linea linea--i" x1="78" y1="224" x2="218" y2="224" />
            <line className="linea linea--d" x1="612" y1="224" x2="757" y2="224" />
            <text className="by" x="433" y="233">BY PENSER</text>
          </svg>
          <p className="intro__hola" id="introHola">{saludo}</p>
        </div>

        <div className="intro__stage" id="introStage" aria-hidden="true">
          <div className="intro__halo" id="introHalo" />
          <div className="intro__deco">
            <div className="intro__orbita" />
            <div className="intro__orbita intro__orbita--2" />
            <svg className="intro__rayos" viewBox="-200 -200 400 400">
              {DIMENSIONES.map(([, color], i) => {
                const rad = ((-90 + i * 36) * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    pathLength={1}
                    x1={0}
                    y1={0}
                    x2={(Math.cos(rad) * 230).toFixed(1)}
                    y2={(Math.sin(rad) * 230).toFixed(1)}
                    stroke={color}
                    style={v({ "--i": i })}
                  />
                );
              })}
            </svg>
            <div className="intro__anillo">
              {DIMENSIONES.map(([nombreDim, color], i) => (
                <span key={i} className="intro__punto" title={nombreDim} style={v({ "--c": color, "--a": `${-90 + i * 36}deg`, "--i": i })} />
              ))}
            </div>
            <span className="intro__chip intro__chip--1" style={v({ "--c": "#9fd3c9", "--i": 0 })}><i />Salud mental</span>
            <span className="intro__chip intro__chip--2" style={v({ "--c": "#ffb48a", "--i": 1 })}><i />Conexión social</span>
            <span className="intro__chip intro__chip--3" style={v({ "--c": "#7fb7e6", "--i": 2 })}><i />Educación continua</span>
            <span className="intro__chip intro__chip--4" style={v({ "--c": "#8fd18a", "--i": 3 })}><i />Bienestar físico</span>
          </div>
          <div className="intro__chispa" />
          <div className="intro__semilla" />
          <svg className="intro__s" id="introS" viewBox="0 0 240 352" aria-hidden="true">
            <defs>
              {FACETAS.map((f, i) => (
                <clipPath key={i} id={`iSc${i}`}>
                  <polygon points={f.puntos} />
                </clipPath>
              ))}
              <clipPath id="iSu">
                {FACETAS.map((f, i) => (
                  <polygon key={i} points={f.puntos} />
                ))}
              </clipPath>
              <linearGradient id="iSbrillo" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset=".5" stopColor="#fff" stopOpacity=".55" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
            </defs>
            {FACETAS.map((f, i) => (
              <g key={i} className="faceta" style={v({ "--dx": `${f.dx}px`, "--dy": `${f.dy}px`, "--r": `${f.r}deg`, "--i": i })}>
                <use href="#prismaS" clipPath={`url(#iSc${i})`} />
              </g>
            ))}
            <use className="entero" href="#prismaS" />
            <g clipPath="url(#iSu)">
              <rect className="brillo" x="-20" y="-20" width="80" height="400" transform="skewX(-20)" />
            </g>
          </svg>
        </div>


            <div className="intro__barra" aria-hidden="true">
              <i />
            </div>
            <div className="intro__controles">
              {bloqueado && (
                <span className="intro__aviso" role="status">
                  Toca para activar el sonido
                </span>
              )}
              <button type="button" className="intro__mute" onClick={alternarSonido} aria-pressed={apagado} aria-label={apagado ? "Activar sonido" : "Silenciar"}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  {apagado ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
                </svg>
              </button>
            </div>
          </>
        )}
      </div>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT_OCULTAR }} />
    </>
  );
}
