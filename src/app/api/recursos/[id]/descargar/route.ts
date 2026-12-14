import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getPerfil } from "@/lib/perfil";

const ES_ID = /^[0-9a-f-]{36}$/i;

// Entrega el archivo de un recurso solo a quien tiene cuenta (y, si el recurso es solo para miembros, membresía vigente).
// El archivo vive en un bucket privado: lo único que sale de aquí es un enlace temporal de un minuto.
export async function GET(request: Request, { params }: RouteContext<"/api/recursos/[id]/descargar">) {
  const { id } = await params;
  const origen = process.env.APP_URL?.trim().replace(/\/$/, "") || new URL(request.url).origin;
  if (!ES_ID.test(id)) return new NextResponse("Recurso no encontrado", { status: 404 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origen}/login?next=${encodeURIComponent("/recursos")}`);

  const admin = createAdminClient();
  const [{ data: recurso }, { data: perfil }] = await Promise.all([
    admin.from("recursos").select("archivo_path, archivo_nombre, published, solo_miembros").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
  ]);
  const esAdmin = perfil?.role === "admin";
  // Lo no publicado solo lo ve administración (para revisarlo antes de publicar).
  if (!recurso || (!recurso.published && !esAdmin)) return new NextResponse("Recurso no encontrado", { status: 404 });

  if (recurso.solo_miembros && !esAdmin) {
    const { membresia } = await getPerfil();
    if (membresia.tipo !== "miembro") return NextResponse.redirect(`${origen}/membresia`);
  }

  // Sin tildes ni signos: el nombre pasa dos veces por codificación de URL y un carácter especial llegaría deformado.
  const ext = recurso.archivo_path.split(".").pop() ?? "pdf";
  const limpio = recurso.archivo_nombre
    .replace(/\.[A-Za-z0-9]+$/, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 ._-]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  const { data } = await admin.storage.from("recursos").createSignedUrl(recurso.archivo_path, 60, { download: `${limpio || "recurso"}.${ext}` });
  if (!data?.signedUrl) return new NextResponse("No se pudo preparar la descarga", { status: 500 });
  return NextResponse.redirect(data.signedUrl);
}
