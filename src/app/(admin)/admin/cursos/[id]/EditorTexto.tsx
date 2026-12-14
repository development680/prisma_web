"use client";

import { useEffect, useRef } from "react";
import styles from "@/styles/editor-curso.module.css";

type Props = { valor: string; onChange: (html: string) => void };

type Boton = { etiqueta: string; titulo: string; comando: string; valor?: string; estilo?: React.CSSProperties; enlace?: boolean };

const BOTONES: Boton[] = [
  { etiqueta: "N", titulo: "Negrita", comando: "bold", estilo: { fontWeight: 900 } },
  { etiqueta: "K", titulo: "Cursiva", comando: "italic", estilo: { fontStyle: "italic" } },
  { etiqueta: "S", titulo: "Subrayado", comando: "underline", estilo: { textDecoration: "underline" } },
  { etiqueta: "T1", titulo: "Título", comando: "formatBlock", valor: "h2" },
  { etiqueta: "T2", titulo: "Subtítulo", comando: "formatBlock", valor: "h3" },
  { etiqueta: "¶", titulo: "Párrafo normal", comando: "formatBlock", valor: "p" },
  { etiqueta: "•", titulo: "Lista con viñetas", comando: "insertUnorderedList" },
  { etiqueta: "1.", titulo: "Lista numerada", comando: "insertOrderedList" },
  { etiqueta: "“ ”", titulo: "Cita", comando: "formatBlock", valor: "blockquote" },
  { etiqueta: "⬅", titulo: "Alinear a la izquierda", comando: "justifyLeft" },
  { etiqueta: "↔", titulo: "Centrar", comando: "justifyCenter" },
  { etiqueta: "☰", titulo: "Justificar", comando: "justifyFull" },
  { etiqueta: "🔗", titulo: "Enlace (https://…)", comando: "createLink", enlace: true },
  { etiqueta: "Tx", titulo: "Quitar formato", comando: "removeFormat" },
];

// Editor de texto con formato (negrita, listas, citas, enlaces, justificado…). Usa la edición nativa del navegador;
// el servidor limpia el resultado antes de guardarlo, así que solo se conservan etiquetas de formato.
export function EditorTexto({ valor, onChange }: Props) {
  const area = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (area.current) area.current.innerHTML = valor;
    // Solo al abrirse: después el contenido lo maneja el propio editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function aplicar(b: Boton) {
    area.current?.focus();
    if (b.enlace) {
      const direccion = window.prompt("Pega el enlace (debe empezar con https://)", "https://");
      if (!direccion) return;
      if (!/^https:\/\//i.test(direccion.trim())) {
        window.alert("El enlace debe empezar con https://");
        return;
      }
      document.execCommand("createLink", false, direccion.trim());
    } else {
      document.execCommand(b.comando, false, b.valor ? `<${b.valor}>` : undefined);
    }
    onChange(area.current?.innerHTML ?? "");
  }

  return (
    <div className={styles.editorTxt}>
      <div className={styles.editorTxtBarra} role="toolbar" aria-label="Formato del texto">
        {BOTONES.map((b) => (
          <button
            key={b.titulo}
            type="button"
            title={b.titulo}
            aria-label={b.titulo}
            style={b.estilo}
            // mouseDown (y no click) para no perder la selección del texto
            onMouseDown={(e) => {
              e.preventDefault();
              aplicar(b);
            }}
          >
            {b.etiqueta}
          </button>
        ))}
      </div>
      <div
        ref={area}
        className={styles.editorTxtArea}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Texto del bloque"
        data-ph="Escribe el contenido del paso…"
        onInput={() => onChange(area.current?.innerHTML ?? "")}
        onPaste={(e) => {
          // Se pega solo texto plano: así no entran estilos raros desde Word o la web.
          e.preventDefault();
          document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        }}
      />
    </div>
  );
}
