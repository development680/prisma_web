import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Rutas que se ven sin iniciar sesión; todo lo demás pide cuenta.
// «/certificado/<código>» se abre sin cuenta: así quien recibe el certificado puede comprobar que es auténtico.
const PUBLICAS = ["/login", "/registro", "/auth", "/privacidad", "/terminos", "/certificado"];

// Modo visitante: secciones que se pueden mirar sin cuenta (portada y listados).
// El detalle de un curso o de un libro (/formacion/<id>, /ebooks/<id>) también se ve;
// las clases, la lectura completa, el perfil y "Mis cursos" siguen pidiendo cuenta.
const VISITANTE_SECCIONES = ["/dimensiones", "/empoderamiento", "/juegos", "/comunidad", "/formacion", "/ebooks", "/podcast", "/recursos", "/membresia", "/actividades"];
// También se ve el detalle de una sola página (un curso, un libro, una actividad, un juego, un video o un episodio).
const VISITANTE_CON_DETALLE = ["/formacion", "/ebooks", "/actividades", "/juegos", "/empoderamiento", "/podcast"];

function esVisible(pathname: string) {
  if (pathname === "/") return true;
  return VISITANTE_SECCIONES.some((s) => pathname === s || (VISITANTE_CON_DETALLE.includes(s) && pathname.startsWith(`${s}/`) && pathname.split("/").length === 3));
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const esPublica = esVisible(pathname) || PUBLICAS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const esAuth = pathname === "/login" || pathname === "/registro";

  if (!user && !esPublica) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  if (user && esAuth) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
