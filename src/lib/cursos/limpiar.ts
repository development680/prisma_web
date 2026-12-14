import "server-only";

import sanitizeHtml from "sanitize-html";

// Los textos de los cursos los escribe la administración con un editor con formato. Antes de guardarlos
// (y antes de mostrarlos) se limpian: solo quedan las etiquetas de formato permitidas (negrita, listas, títulos,
// citas, justificado y enlaces https). Cualquier otra cosa (scripts, estilos raros, enlaces peligrosos) se elimina.
export function limpiarTextoRico(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "div", "span", "strong", "b", "em", "i", "u", "s", "h2", "h3", "ul", "ol", "li", "blockquote", "a"],
    allowedAttributes: { "*": ["style"], a: ["href", "target", "rel"] },
    allowedSchemes: ["https", "mailto"],
    allowedSchemesAppliedToAttributes: ["href"],
    allowedStyles: { "*": { "text-align": [/^(left|right|center|justify)$/] } },
    transformTags: { a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer" }) },
    disallowedTagsMode: "discard",
  })
    .trim()
    .slice(0, 60000);
}
