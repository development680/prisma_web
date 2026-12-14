import { createClient } from "@/lib/supabase/server";
import { getPerfil } from "@/lib/perfil";
import { Marco } from "@/components/plataforma/Marco";
import { PrismaIntro } from "@/components/intro/PrismaIntro";

// Estructura de la plataforma (barra lateral, buscador y perfil). Las páginas que se pueden mirar sin cuenta las
// deja pasar proxy.ts (modo visitante); las personales y las clases piden la sesión allí mismo.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // El botón de WhatsApp solo aparece si se configuró el enlace (NEXT_PUBLIC_WHATSAPP_URL); no se inventa un número.
  const whatsapp = (process.env.NEXT_PUBLIC_WHATSAPP_URL ?? "").trim();
  const whatsappUrl = whatsapp.startsWith("https://") ? whatsapp : null;
  const { count: recursos } = await supabase.from("recursos").select("id", { count: "exact", head: true }).eq("published", true);
  const hayRecursos = (recursos ?? 0) > 0;

  if (!user) {
    return (
      <>
        <PrismaIntro />
        <Marco nombre="" correo="" esMiembro={false} esAdmin={false} visitante hayRecursos={hayRecursos} whatsappUrl={whatsappUrl}>
          {children}
        </Marco>
      </>
    );
  }

  const [{ data: datos }, perfil] = await Promise.all([supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle(), getPerfil()]);
  const nombre = datos?.full_name?.trim() || "";
  // El panel de administración está en este mismo sitio (/admin). Aquí solo se muestra el acceso a quien tiene
  // el rol admin (el panel vuelve a comprobar el rol por su cuenta: ocultar el botón no es la protección).
  const esAdmin = datos?.role === "admin";

  return (
    <>
      <PrismaIntro nombre={nombre.split(/\s+/)[0] || null} />
      <Marco nombre={nombre} correo={user.email ?? ""} esMiembro={perfil.membresia.tipo === "miembro"} esAdmin={esAdmin} hayRecursos={hayRecursos} whatsappUrl={whatsappUrl}>
        {children}
      </Marco>
    </>
  );
}
