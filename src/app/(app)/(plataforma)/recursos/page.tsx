import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getAvisos } from "@/lib/avisos";
import { getPerfil } from "@/lib/perfil";
import { getRecursosPublicados } from "@/lib/biblioteca";
import { RUTAS } from "@/lib/plataforma";
import { Cab, MuyPronto, Pag } from "@/components/plataforma/Pagina";
import { ListaRecursos } from "@/components/plataforma/ListaRecursos";

export const metadata: Metadata = { title: "Recursos | PRISMA" };

// Guías y plantillas descargables que publica el equipo desde el panel. Sin ninguna publicada se ve "Muy pronto" con el aviso.
export default async function Recursos() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const [recursos, avisos, perfil] = await Promise.all([getRecursosPublicados(), getAvisos(), user ? getPerfil() : Promise.resolve(null)]);

  return (
    <Pag color={RUTAS.recursos.color}>
      <Cab ruta={RUTAS.recursos} sub="Guías y plantillas imprimibles con letra grande: organízate, cuídate y ten todo a mano." />
      {recursos.length === 0 ? (
        <MuyPronto titulo="Los primeros recursos llegan muy pronto" texto="Estamos preparando guías y plantillas para imprimir. Cuando estén listas, las vas a encontrar aquí." seccion="recursos" avisado={avisos.includes("recursos")} />
      ) : (
        <ListaRecursos recursos={recursos} esMiembro={perfil?.membresia.tipo === "miembro"} tieneCuenta={!!user} />
      )}
    </Pag>
  );
}
