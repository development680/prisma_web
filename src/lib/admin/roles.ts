// Roles del panel. Va aparte de guard.ts porque el menú (que corre en el navegador) también necesita esta lista,
// y guard.ts es solo del servidor. La seguridad real está en la base de datos (políticas RLS) y en cada acción de servidor;
// ocultar un enlace del menú es solo comodidad.

export type Rol = "member" | "admin" | "editor_novedades";

export const ROLES: { valor: Rol; nombre: string; detalle: string }[] = [
  { valor: "member", nombre: "Miembro", detalle: "Usa la plataforma; no entra al panel." },
  { valor: "editor_novedades", nombre: "Editor de novedades", detalle: "Solo ve Novedades y Podcast y videos." },
  { valor: "admin", nombre: "Administrador", detalle: "Ve y edita todo el panel." },
];

export const esRol = (v: unknown): v is Rol => v === "member" || v === "admin" || v === "editor_novedades";

export const nombreDeRol = (v: string | null | undefined) => ROLES.find((r) => r.valor === v)?.nombre ?? "Miembro";

// Pantallas del panel que puede abrir quien es editor (todas las demás son solo de administración).
export const RUTAS_EDITOR = ["/admin/novedades", "/admin/multimedia"] as const;

export function puedeAbrir(rol: Rol, href: string): boolean {
  if (rol === "admin") return true;
  if (rol === "editor_novedades") return RUTAS_EDITOR.some((r) => href === r || href.startsWith(`${r}/`));
  return false;
}
