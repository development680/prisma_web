# PRISMA fácil

Versión sencilla de PRISMA (Corporación Penser) para personas mayores: pocas cosas por pantalla, letra grande y un **menú a la izquierda, como en Netflix**, con las secciones de contenido: **Formación, E-Books, Podcast, Empoderamiento, Global Education by PENSER, Juegos y Actividades** (más Inicio y Mi cuenta). En pantallas chicas el menú se abre con el botón «Menú».

Es un proyecto **independiente** de PRISMA (su propia carpeta, su propio repositorio, su propio sitio y despliegue) y es la versión de trabajo oficial. Lo único que comparte con PRISMA es el **mismo Supabase**: las cuentas, los cursos, los libros y el progreso de las actividades son los mismos. Quien ya tiene cuenta en PRISMA entra igual aquí.

## Qué hace y qué no

- Hace: iniciar sesión / crear cuenta (correo o Google), Formación con avance, E-Books con muestra y descarga, Juegos, las Actividades de cada una de las 10 dimensiones, y **Mi cuenta** (mis datos, letra y colores, membresía, progreso y contraseña).
- No hace: cobros. Comprar un libro, la membresía y el perfil viven en PRISMA; este sitio enlaza allá (`NEXT_PUBLIC_PRISMA_URL`).

## Cómo agregar contenido a Podcast, Empoderamiento y Global Education

Esas tres secciones leen su contenido de `src/content/catalogo.ts`. Hoy están **vacías** (la pantalla dice «Muy pronto»). Para publicar un video, un episodio o un contenido, agrega un objeto a la lista de la sección (hay un ejemplo comentado en el archivo) y sube el cambio a GitHub: el sitio se actualiza solo. Acepta enlaces de YouTube, audios `.mp3`, episodios de Spotify o un enlace externo.

## Correr en tu computador

```bash
npm install
cp .env.local.example .env.local   # y completa los valores (los mismos de PRISMA)
npm run dev                        # siempre en el puerto 3001; el 3000 queda para PRISMA
```

Abre http://localhost:3001

## Publicar

Va al mismo servidor de AWS que PRISMA, en otro puerto (3001) y otra dirección. La preparación se hace una sola vez con `deploy/setup-server.sh`, y después cada push a `main` se publica solo (GitHub Actions: `.github/workflows/deploy.yml`). Los secretos del repositorio son los mismos nombres que usa PRISMA: `SSH_PRIVATE_KEY`, `SSH_HOST`, `SSH_USER`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Estructura

- `src/app/(app)/` — las pantallas con el menú de la izquierda (`formacion`, `ebooks`, `podcast`, `empoderamiento`, `global-education`, `juegos`, `actividades`, `perfil`).
- `src/app/(app)/perfil/` — Mi cuenta: un menú de pantallas simples (datos, letra y colores, membresía, progreso, contraseña).
- `src/app/(lector)/` — el lector de la muestra de un libro (pantalla completa).
- `src/app/login`, `src/app/registro`, `src/app/auth/callback` — entrar y crear cuenta.
- `src/components/actividades/` — las actividades interactivas (copiadas de PRISMA).
- `src/components/facil/` — menú lateral, carril de carteles, lista y reproductor de contenido, íconos.
- `src/components/juegos/` — los juegos (copiados de PRISMA).
- `src/lib/secciones.ts` — la lista de secciones del menú (un solo lugar para cambiar nombres u orden).
- `src/content/catalogo.ts` — el contenido de Podcast, Empoderamiento y Global Education.
- `src/lib/` — acceso a Supabase y datos.
- `supabase/` — copia de las migraciones que este sitio necesita (la base de datos es la misma de PRISMA).

## Diseño de la plataforma
El diseño sale de `prisma_fa.html` (barra lateral con grupos, buscador global, menú de perfil y una página por sección). Está en `src/styles/plataforma.module.css` y `src/components/plataforma/`; las páginas nuevas viven en `src/app/(app)/(plataforma)/`. Las pantallas de detalle (curso, libro, actividad, perfil) siguen en `src/app/(app)/(clasico)/` con su diseño anterior hasta que se rediseñen.
