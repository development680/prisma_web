"use client";

import { useSyncExternalStore } from "react";

const nunca = () => () => {};

function saludoPorHora() {
  const h = new Date().getHours();
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

// "Buenos días / tardes / noches" según la hora del aparato de la persona. En el servidor se muestra "Hola".
export function SaludoHora() {
  const saludo = useSyncExternalStore(nunca, saludoPorHora, () => "Hola");
  return <>{saludo}</>;
}
