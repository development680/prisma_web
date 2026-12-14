# Base de datos de PRISMA fácil

PRISMA fácil **no tiene una base de datos propia**: usa el mismo proyecto de Supabase que PRISMA
(así las cuentas, los cursos, los libros y el progreso son los mismos). Por eso las tablas base
(`profiles`, `libros_catalogo`, `activity_progress`…) están en el `schema.sql` del proyecto PRISMA.

En `migraciones/` hay una copia de las migraciones que este sitio necesita, para que el proyecto se
entienda por sí solo. Se pegan en el editor SQL de Supabase (se pueden ejecutar más de una vez):

| Archivo | Para qué |
|---|---|
| `23-cursos.sql`, `25-cursos-pasos.sql`, `26-explicacion-texto.sql`, `27-borrador-cursos.sql` | Formaciones (cursos, unidades, pasos, borrador/publicado) |
| `24-avisos-secciones.sql` | «Avísame» de las secciones que aún no tienen contenido |
| `28-multimedia.sql` | Podcast, Empoderamiento y Global Education |
| `29-contenido-visto.sql` | Lo «sin ver» de «Recién llegado», guardado en la cuenta |
| `30-planes-membresia.sql` | Los 3 planes de membresía (Esencial US$15, Plus US$20, Premium US$30): columna del plan y precios |
| `31-beneficios-membresia.sql` | Cupo mensual de e-books de Follower Support (`membership_picks`) y solicitudes de beneficios (`beneficio_solicitudes`) |
| `32-rol-editor.sql` | Rol «editor_novedades» (solo Novedades y Podcast y videos en el panel): función `is_editor_novedades()` y sus políticas |
| `33-recursos-recordatorios.sql` | Recursos descargables (`recursos`), campanita de avisos (`notificaciones`) y recordatorios del panel (`recordatorios`, funciones `enviar_recordatorio` / `enviar_recordatorios_vencidos`, programación opcional con pg_cron) |
| `34-actividades-certificados.sql` | Actividades calificadas de los cursos (`course_activities`), entregas (`course_submissions`) y certificados (`certificates`) |
| `35-cursos-bloques.sql` | Cursos con secciones, pasos y bloques libres (`course_steps`); preguntas con 2–6 opciones y explicación; los cursos anteriores se convierten solos al abrirlos |

El contenido (cursos, libros, podcast, videos) se carga desde el panel de administración de PRISMA
(`/admin`), que sigue viviendo en el proyecto PRISMA.
