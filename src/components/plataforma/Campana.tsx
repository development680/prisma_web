"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "@/styles/plataforma.module.css";
import { getMisNotificaciones, marcarLeida, marcarTodasLeidas } from "@/lib/notificaciones-actions";
import type { Notificacion } from "@/lib/notificaciones-tipos";
import { Ico } from "./Ico";

const CADA_CUANTO_MS = 2 * 60 * 1000;

function hace(iso: string): string {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "Ahora";
  if (min < 60) return `Hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Hace ${h} ${h === 1 ? "hora" : "horas"}`;
  const d = Math.floor(h / 24);
  if (d < 30) return `Hace ${d} ${d === 1 ? "día" : "días"}`;
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short" });
}

// Campanita de avisos del equipo (recordatorios, compras aprobadas, respuestas a beneficios).
export function Campana() {
  const [abierta, setAbierta] = useState(false);
  const [items, setItems] = useState<Notificacion[]>([]);
  const [sinLeer, setSinLeer] = useState(0);
  const caja = useRef<HTMLDivElement>(null);

  const cargar = useCallback(async () => {
    try {
      const r = await getMisNotificaciones();
      setItems(r.items);
      setSinLeer(r.sinLeer);
    } catch {
      // sin conexión: se queda con lo último que se vio
    }
  }, []);

  // Se revisa al entrar y cada dos minutos mientras la pestaña esté a la vista.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de los avisos
    cargar();
    const id = setInterval(() => document.visibilityState === "visible" && cargar(), CADA_CUANTO_MS);
    return () => clearInterval(id);
  }, [cargar]);

  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: MouseEvent) => caja.current && !caja.current.contains(e.target as Node) && setAbierta(false);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierta(false);
    document.addEventListener("click", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("click", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierta]);

  function alternar() {
    const abrir = !abierta;
    setAbierta(abrir);
    if (abrir) cargar();
  }

  async function leer(n: Notificacion) {
    setAbierta(false);
    if (n.leida) return;
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, leida: true } : x)));
    setSinLeer((c) => Math.max(0, c - 1));
    await marcarLeida(n.id);
  }

  async function leerTodas() {
    setItems((prev) => prev.map((x) => ({ ...x, leida: true })));
    setSinLeer(0);
    await marcarTodasLeidas();
  }

  return (
    <div className={styles.campana} ref={caja}>
      <button type="button" className={styles.campanaBtn} aria-haspopup="true" aria-expanded={abierta} aria-label={sinLeer > 0 ? `Avisos: ${sinLeer} sin leer` : "Avisos"} onClick={alternar}>
        <Ico k="campana" />
        {sinLeer > 0 && <span className={styles.campanaN}>{sinLeer > 9 ? "9+" : sinLeer}</span>}
      </button>
      {abierta && (
        <div className={styles.campanaMenu} role="dialog" aria-label="Avisos">
          <div className={styles.campanaCab}>
            <b>Avisos</b>
            {sinLeer > 0 && (
              <button type="button" onClick={leerTodas}>
                Marcar todo como leído
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div className={styles.campanaVacia}>No tienes avisos por ahora.</div>
          ) : (
            <ul className={styles.campanaLista}>
              {items.map((n) => {
                const contenido = (
                  <>
                    <b>{n.titulo}</b>
                    {n.cuerpo && <span>{n.cuerpo}</span>}
                    <small>{hace(n.creada)}</small>
                  </>
                );
                const clase = `${styles.campanaItem} ${n.leida ? "" : styles.campanaNueva}`;
                return (
                  <li key={n.id}>
                    {n.enlace?.startsWith("/") ? (
                      <Link href={n.enlace} className={clase} onClick={() => leer(n)}>
                        {contenido}
                      </Link>
                    ) : n.enlace ? (
                      <a href={n.enlace} className={clase} target="_blank" rel="noopener noreferrer" onClick={() => leer(n)}>
                        {contenido}
                      </a>
                    ) : (
                      <button type="button" className={clase} onClick={() => leer(n)}>
                        {contenido}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
