"use client";

import { useAccessibilityPrefs, type TextSize, type Theme } from "@/lib/accessibility/AccessibilityContext";
import styles from "@/styles/facil.module.css";
import { IconoCheck } from "@/components/facil/iconos";

const TAMANOS: { valor: TextSize; letra: string; nombre: string; px: number }[] = [
  { valor: "normal", letra: "A", nombre: "Normal", px: 24 },
  { valor: "grande", letra: "A", nombre: "Grande", px: 34 },
  { valor: "muy-grande", letra: "A", nombre: "Muy grande", px: 46 },
];

const TEMAS: { valor: Theme; nombre: string; texto: string; clase: string }[] = [
  { valor: "oscuro", nombre: "Oscuro", texto: "Fondo oscuro, letras claras.", clase: styles.muestraOscuro },
  { valor: "claro", nombre: "Claro", texto: "Fondo claro, letras oscuras.", clase: styles.muestraClaro },
  { valor: "auto", nombre: "Automático", texto: "Se adapta a tu aparato.", clase: styles.muestraAuto },
];

export function AparienciaPanel() {
  const { textSize, setTextSize, theme, setTheme, highContrast, setHighContrast, reducedMotion, setReducedMotion } = useAccessibilityPrefs();

  return (
    <div className={styles.ajustes}>
      <section className={styles.bloqueAjuste} aria-labelledby="tam">
        <h2 className={styles.subtitulo} id="tam">
          Tamaño de la letra
        </h2>
        <div className={styles.opciones} role="radiogroup" aria-labelledby="tam">
          {TAMANOS.map((t) => (
            <button
              key={t.valor}
              type="button"
              role="radio"
              aria-checked={textSize === t.valor}
              className={`${styles.opcion} ${textSize === t.valor ? styles.opcionOn : ""}`}
              onClick={() => setTextSize(t.valor)}
            >
              <b style={{ fontSize: t.px }}>{t.letra}</b>
              <span>{t.nombre}</span>
              {textSize === t.valor && (
                <i className={styles.opcionCheck}>
                  <IconoCheck size={22} />
                </i>
              )}
            </button>
          ))}
        </div>
        <p className={styles.muestraTexto}>
          <b>Así se verá tu texto.</b> Hoy es un buen día para aprender algo nuevo.
        </p>
      </section>

      <section className={styles.bloqueAjuste} aria-labelledby="tema">
        <h2 className={styles.subtitulo} id="tema">
          Colores
        </h2>
        <div className={styles.opciones} role="radiogroup" aria-labelledby="tema">
          {TEMAS.map((t) => (
            <button
              key={t.valor}
              type="button"
              role="radio"
              aria-checked={theme === t.valor}
              className={`${styles.opcion} ${theme === t.valor ? styles.opcionOn : ""}`}
              onClick={() => setTheme(t.valor)}
            >
              <span className={`${styles.muestraColor} ${t.clase}`} aria-hidden="true">
                <i />
                <i />
              </span>
              <span>{t.nombre}</span>
              <small>{t.texto}</small>
              {theme === t.valor && (
                <i className={styles.opcionCheck}>
                  <IconoCheck size={22} />
                </i>
              )}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.bloqueAjuste} aria-labelledby="ayudas">
        <h2 className={styles.subtitulo} id="ayudas">
          Ayudas
        </h2>
        <div className={styles.interruptores}>
          <label className={styles.interruptor}>
            <span>
              <b>Letras más marcadas</b>
              <small>Más contraste entre el texto y el fondo.</small>
            </span>
            <input type="checkbox" checked={highContrast} onChange={(e) => setHighContrast(e.target.checked)} />
            <span className={styles.interruptorSw} aria-hidden="true" />
            <em>{highContrast ? "Sí" : "No"}</em>
          </label>
          <label className={styles.interruptor}>
            <span>
              <b>Menos movimiento</b>
              <small>Quita las animaciones de la pantalla.</small>
            </span>
            <input type="checkbox" checked={reducedMotion} onChange={(e) => setReducedMotion(e.target.checked)} />
            <span className={styles.interruptorSw} aria-hidden="true" />
            <em>{reducedMotion ? "Sí" : "No"}</em>
          </label>
        </div>
      </section>

      <p className={styles.nota}>
        <small>Estos cambios se guardan en este aparato (computador, tablet o celular). Si entras desde otro, tendrás que elegirlos de nuevo.</small>
      </p>
    </div>
  );
}
