"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/styles/plataforma.module.css";
import { signOut } from "@/lib/auth/actions";
import { buscar, type ResultadoBusqueda } from "@/lib/buscar-actions";
import { useAccessibilityPrefs } from "@/lib/accessibility/AccessibilityContext";
import { MENU, rutaActiva, type Ruta } from "@/lib/plataforma";
import { Ico, Ph } from "./Ico";
import { Campana } from "./Campana";

type Props = {
  nombre: string;
  correo: string;
  esMiembro: boolean;
  esAdmin: boolean;
  visitante?: boolean;
  // «Recursos» solo aparece en el menú cuando ya hay alguno publicado (si no, sería una pantalla vacía).
  hayRecursos?: boolean;
  whatsappUrl: string | null;
  children: ReactNode;
};

// Secciones personales: un visitante no las ve en el menú (le pedirían iniciar sesión).
const SOLO_CON_CUENTA = new Set(["mis-cursos", "espectro", "beneficios", "contribuciones"]);

// Estructura de toda la plataforma: barra lateral con grupos, barra de arriba (buscador, "Hazte miembro",
// menú de perfil) y el contenido de cada página.
export function Marco({ nombre, correo, esMiembro, esAdmin, visitante = false, hayRecursos = false, whatsappUrl, children }: Props) {
  const ruta = usePathname();
  const activa = rutaActiva(ruta);
  const { resolvedTheme, setTheme } = useAccessibilityPrefs();

  // La barra y el menú del perfil se cierran solos al cambiar de página: se guardan "en" la ruta donde se abrieron.
  const [lateralEn, setLateralEn] = useState<string | null>(null);
  const [perfilEn, setPerfilEn] = useState<string | null>(null);
  const [hoverAbierta, setHoverAbierta] = useState(false);
  const lateralAbierta = lateralEn === ruta || hoverAbierta;
  const perfilAbierto = perfilEn === ruta;

  const [consulta, setConsulta] = useState("");
  const [resultados, setResultados] = useState<ResultadoBusqueda[] | null>(null);
  const cajaBuscar = useRef<HTMLDivElement>(null);
  const cajaPerfil = useRef<HTMLDivElement>(null);

  // En computador la barra se abre al pasar el mouse; en celular, con el botón de menú.
  const conMouse = () => typeof matchMedia === "function" && matchMedia("(hover:hover) and (min-width:901px)").matches;

  // Búsqueda con una pausa corta para no consultar en cada tecla.
  useEffect(() => {
    const q = consulta.trim();
    if (q.length < 2) return;
    let vigente = true;
    const t = setTimeout(() => {
      buscar(q)
        .then((r) => vigente && setResultados(r))
        .catch(() => vigente && setResultados([]));
    }, 220);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [consulta]);

  useEffect(() => {
    const fuera = (e: MouseEvent) => {
      const el = e.target as Node;
      if (cajaPerfil.current && !cajaPerfil.current.contains(el)) setPerfilEn(null);
      if (cajaBuscar.current && !cajaBuscar.current.contains(el)) setResultados(null);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLateralEn(null);
        setPerfilEn(null);
        setResultados(null);
      }
    };
    document.addEventListener("click", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("click", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, []);

  const enlace = (r: Ruta) => (
    <Link key={r.id} href={r.href} className={styles.navLink} style={{ ["--lc" as string]: r.color }} title={r.titulo} aria-current={activa?.id === r.id ? "page" : undefined}>
      <Ico k={r.icono} />
      <span>{r.titulo}</span>
    </Link>
  );

  const inicial = (nombre.trim()[0] ?? correo[0] ?? "?").toUpperCase();
  const claro = resolvedTheme === "claro";
  const mostrarResultados = consulta.trim().length >= 2 ? resultados : null;

  return (
    <div className={styles.app}>
      <div className={styles.fondo} aria-hidden="true" />

      <div className={styles.sideCol}>
        <nav
          className={`${styles.side} ${lateralAbierta ? styles.abierta : ""}`}
          aria-label="Menú principal"
          onMouseEnter={() => conMouse() && setHoverAbierta(true)}
          onMouseLeave={() => setHoverAbierta(false)}
        >
          <button type="button" className={styles.marca} aria-label="Abrir o cerrar menú" aria-expanded={lateralAbierta} onClick={() => setLateralEn(lateralEn === ruta ? null : ruta)}>
            <Image className={styles.marcaIcono} src="/prisma-icono.png" alt="" width={44} height={44} priority />
            <span className={styles.marcaLogo}>
              <Image className="logo-oscuro" src="/prisma-logo.png" alt="PRISMA by Penser" width={152} height={46} priority />
              <Image className={`logo-claro ${styles.logoClaro}`} src="/prisma-logo-light.png" alt="" width={152} height={46} priority />
            </span>
          </button>
          <div className={styles.sideScroll}>
            {MENU.filter((m) => !visitante || (m.tipo === "enlace" ? !SOLO_CON_CUENTA.has(m.ruta.id) : m.tipo !== "sub")).map((m, i) =>
              m.tipo === "enlace" ? (
                enlace(m.ruta)
              ) : m.tipo === "sub" ? (
                <div key={i} className={styles.sideSub}>
                  {m.texto}
                </div>
              ) : (
                <div key={i} className={`${styles.grupo} ${m.clase === "abierto" ? styles.grupoAbierto : styles.grupoMiembros}`}>
                  <div className={styles.grupoT}>
                    <i>
                      <Ico k={m.clase === "abierto" ? "abierto" : "corona"} />
                    </i>
                    <span>{m.titulo}</span>
                  </div>
                  {m.rutas.filter((r) => r.id !== "recursos" || hayRecursos).map(enlace)}
                </div>
              ),
            )}
          </div>
        </nav>
      </div>
      <div className={`${styles.velo} ${lateralEn === ruta ? styles.on : ""}`} onClick={() => setLateralEn(null)} aria-hidden="true" />

      <div className={styles.cuerpo}>
        <header className={styles.top}>
          <button type="button" className={styles.menuMovil} aria-label="Abrir menú" onClick={() => setLateralEn(ruta)}>
            <Ico k="menu" />
          </button>

          <div className={styles.buscar} role="search" ref={cajaBuscar}>
            <Ico k="buscar" />
            <input
              type="search"
              placeholder="Buscar cursos, e-books, juegos…"
              aria-label="Buscar en PRISMA"
              autoComplete="off"
              value={consulta}
              onChange={(e) => {
                setConsulta(e.target.value);
                if (e.target.value.trim().length < 2) setResultados(null);
              }}
            />
            {mostrarResultados && (
              <div className={styles.resultados}>
                {mostrarResultados.length > 0 ? (
                  mostrarResultados.map((x) => (
                    <Link
                      key={`${x.tipo}-${x.href}`}
                      href={x.href}
                      className={styles.res}
                      style={{ ["--rc" as string]: x.color }}
                      onClick={() => {
                        setResultados(null);
                        setConsulta("");
                      }}
                    >
                      <span className={styles.resM}>
                        <Ph color={x.color} img={x.imagen} />
                      </span>
                      <span>
                        <small>{x.tipo}</small>
                        <b>{x.titulo}</b>
                      </span>
                    </Link>
                  ))
                ) : (
                  <div className={styles.resVacio}>No encontramos nada con esa palabra.</div>
                )}
              </div>
            )}
          </div>

          {!esMiembro && (
            <Link className={`${styles.btn} ${styles.btnOro}`} href="/membresia">
              <Ico k="corona" size={18} />
              <span>Hazte miembro</span>
            </Link>
          )}

          {visitante && (
            <>
              <Link className={`${styles.btn} ${styles.btnG} ${styles.btnS}`} href={`/login?next=${encodeURIComponent(ruta)}`}>
                Entrar
              </Link>
              <Link className={`${styles.btn} ${styles.btnP} ${styles.btnS}`} href="/registro">
                Crear mi cuenta
              </Link>
            </>
          )}

          {!visitante && <Campana />}

          {!visitante && (
          <div className={styles.perfil} ref={cajaPerfil}>
            <button type="button" className={styles.avatar} aria-haspopup="true" aria-expanded={perfilAbierto} aria-label="Menú de perfil" onClick={() => setPerfilEn(perfilAbierto ? null : ruta)}>
              {inicial}
            </button>
            {perfilAbierto && (
              <div className={styles.menuP}>
                <div className={styles.menuPYo}>
                  <span className={styles.avatar}>{inicial}</span>
                  <div>
                    <b>{nombre || correo}</b>
                    <small>{correo}</small>
                  </div>
                </div>
                <Link href="/perfil">
                  <Ico k="persona" />
                  Mi perfil
                </Link>
                <Link href="/membresia">
                  <Ico k="corona" />
                  {esMiembro ? "Mi membresía" : "Hazte miembro"}
                </Link>
                <Link href="/perfil/progreso">
                  <Ico k="medalla" />
                  Mi progreso
                </Link>
                {esAdmin && (
                  <Link href="/admin">
                    <Ico k="admin" />
                    Panel de administración
                  </Link>
                )}
                <button type="button" onClick={() => setTheme(claro ? "oscuro" : "claro")}>
                  <Ico k={claro ? "luna" : "sol"} />
                  <span>{claro ? "Modo oscuro" : "Modo claro"}</span>
                </button>
                <form action={signOut}>
                  <button type="submit" className={styles.salir}>
                    <Ico k="salir" />
                    Cerrar sesión
                  </button>
                </form>
              </div>
            )}
          </div>
          )}
        </header>

        <main id="contenido">{children}</main>
      </div>

      {whatsappUrl && (
        <a className={styles.wa} href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" />
          </svg>
        </a>
      )}
    </div>
  );
}
