# Panel de administración de PRISMA fácil: qué se tomó del panel de PENSER

Origen: `documentacion_panel_admin_PENSER.md` (14 de diciembre de 2026). PRISMA fácil ya tenía un panel propio
(Next.js con acciones de servidor, diseño propio); se adaptó lo que PENSER tiene y a PRISMA le faltaba. La arquitectura
es distinta (PENSER: React + Supabase directo; PRISMA: acciones de servidor), pero la regla es la misma: **la seguridad
está en la base de datos y en cada acción, no en el menú**.

| Módulo PENSER | En PRISMA fácil | Estado |
|---|---|---|
| Roles (`admin`, `editor_novedades`) | `profiles.role` con `member`/`admin`/`editor_novedades`; guardas `requireAdmin` y `requireStaff`; menú filtrado; migración 32 | **Hecho (fase 1)** |
| Usuarios + cambio de rol | Usuarios: selector «Rol en el panel» (no se puede cambiar el propio) | **Hecho (fase 1)** |
| Compras (aprobar/rechazar a mano) | `/admin/compras` sobre `membership_payments` (membresía y e-books) | **Hecho (fase 1)** |
| Novedades | Ya existía («Portada / mosaico», ofertas, libros); el editor solo ve la portada/mosaico | Hecho |
| Contenidos (podcast, ponencias…) | Ya existe como «Podcast y videos» (`/admin/multimedia`); lo puede usar el editor | Hecho |
| Portada (carrusel de destacados) | Las novedades marcadas como destacadas hacen de portada | Existe, por revisar |
| Resumen | Dashboard existente | Existe; sin analítica de uso ni campañas |
| Cursos: editor de contenido | Pasos fijos por unidad (decisión del 14/12). Fase 3: subir/bajar, duplicar y traer unidades de otro curso; subir/bajar enlaces y preguntas, duplicar preguntas; contador de cambios, «Descartar», «Volver a lo publicado», Ctrl+S; publicar solo lo que cambió; vista previa | **Hecho (fase 3)** |
| Recursos (guías descargables) | `/admin/recursos` (subir PDF/Word/Excel/texto, portada, «solo miembros», borrador/publicado) y `/recursos` público con descarga por enlace temporal; migración 33 | **Hecho (fase 2)** |
| Recordatorios (mensajes + campanita) | `/admin/recordatorios` (a todos / a miembros / a quienes empezaron un curso; enviar ya o programar) + campanita en el encabezado; también avisa al aprobar una compra o responder un beneficio; migración 33 | **Hecho (fase 2)** |
| Participantes del curso | Pestaña «Participantes»: quién empezó, avance por unidad, estado (en curso / finalizó / inactivo 14 días), reiniciar avance, CSV. No hay «dar/quitar acceso»: en PRISMA los cursos publicados los abre cualquier cuenta | **Hecho (fase 3)** |
| Calificaciones, actividades con rúbrica e IA | Pestaña «Actividades» del curso (rúbrica 5 niveles, intentos, nota para aprobar), `/admin/calificaciones`, entrega de la persona en `/formacion/<id>`; IA opcional con `GEMINI_API_KEY` (sin probar); migración 34 | **Hecho (fase 4)** |
| Certificados | `/admin/certificados` (ver, emitir a mano, retirar), emisión automática al aprobar todas las actividades y terminar todas las unidades, página pública `/certificado/<código>` para imprimir; migración 34 | **Hecho (fase 4)** |
| Analítica y campañas | — | Pendiente (opcional) |

## Fases

1. **Hecha:** rol editor + Compras.
2. **Hecha:** Recursos + Recordatorios (con campanita de avisos).
3. **Hecha:** cursos — duplicar y mover unidades, traer unidades de otro curso, publicar solo lo que cambió, vista previa y pestaña Participantes.
4. **Hecha:** actividades calificadas, calificaciones y certificados.
4b. **Hecha (sin probar con sesión de administrador):** editor de cursos con bloques libres, como el de PENSER (migración 35).
5. Analítica de uso y campañas.

## Cómo se prueba la fase 1

Con la migración 32 corrida: entrar con un administrador y cambiar el rol de una cuenta de prueba a «Editor de novedades»;
con esa cuenta el menú solo muestra Novedades y Podcast y videos, y escribir `/admin/usuarios` a mano la devuelve a Novedades.
En Compras, un pago pendiente se aprueba o rechaza desde la fila; al aprobar, la persona recibe el acceso (e-book o +30 días de membresía).

## Cómo se prueba la fase 2

Con la migración 33 corrida: en `/admin/recursos` crear un recurso (subir un PDF), publicarlo y comprobar que sale en `/recursos`
y que se descarga con sesión iniciada (si es «solo miembros», una cuenta sin membresía va a /membresia). En `/admin/recordatorios`
enviar un mensaje a «todas las personas» y ver que en otra cuenta la campanita muestra el número y el aviso; un mensaje
programado sale a su hora (con pg_cron cada 5 minutos; sin él, cuando alguien abre la campanita o el panel de recordatorios).
La migración 33 se probó en un Postgres local con las tablas simuladas (envío por audiencia, no reenvío, permisos por rol).

## Cómo se prueba la fase 3

Sin migraciones nuevas. En `/admin/cursos/<curso>`: subir/bajar y duplicar una unidad; «Traer unidades de otro curso»; el botón Guardar muestra
el número de cambios y «Descartar» los deshace; el ojo de cada unidad abre la vista previa (`/formacion/<curso>/previa/<n>`), donde se
puede probar el cuestionario sin guardar intentos. Al publicar solo se escriben las unidades, enlaces y preguntas que cambiaron.
La pestaña Participantes muestra a quienes ya terminaron alguna unidad o intentaron un cuestionario.
La lógica de qué se escribe al publicar (`planDePublicacion` en `src/lib/cursos/doc.ts`) se probó aparte con casos de ejemplo.

## Cómo se prueba la fase 4

Con la migración 34 corrida y un curso **en borrador o de prueba**: en `/admin/cursos/<curso>` pestaña «Actividades», crear una actividad con su rúbrica
(se guarda al instante; el curso debe estar publicado para que las personas la vean). Con otra cuenta, entregar un PDF (o un enlace si es de video).
En `/admin/calificaciones` aparece «Por calificar»; al guardar la nota la persona recibe un aviso en la campanita. Al aprobar todas las actividades
y terminar todas las unidades se emite el certificado, que se ve en `/certificado/<código>` (sin sesión) y en `/admin/certificados`.
La IA (Gemini) solo funciona si el servidor tiene `GEMINI_API_KEY` (y opcionalmente `GEMINI_MODEL`); no se probó. Sin clave, todo se califica a mano.
La migración 34 se probó en un Postgres local (permisos, una sola entrega en revisión, certificado único).

## Editor de cursos con bloques libres (migración 35)

Cada curso tiene **secciones** (antes «unidades»; son lo que mide el avance) y cada sección tiene **pasos libres** armados con **bloques**:
texto con formato (títulos, listas, citas, enlaces), imagen, video de YouTube, audio/podcast, presentación PDF (subida o de Drive), archivo descargable,
botón con enlace, quiz y actividad calificada. En `/admin/cursos/<curso>`: a la izquierda la estructura (secciones y pasos, con subir/bajar/duplicar/quitar,
«Agregar paso» e «Importar paso» de otro curso); a la derecha el paso elegido con sus bloques, la paleta «Agregar bloque» y plantillas rápidas
(Video + PDF, Video + quiz). El quiz admite 2 a 6 opciones por pregunta, explicación opcional, nota mínima, intentos (0 = ilimitados), mezclar y
mostrar respuestas al aprobar; «Pegar varias desde un texto» convierte `1. Pregunta / a) Opción / b) Opción correcta * / Respuesta: b / Explicación:`.
Se guarda con «Guardar cambios» (Ctrl+S) y se publica con «Publicar», igual que antes (borrador → publicado, solo se escribe lo que cambió).

**Antes de usarlo:** pegar `supabase/migraciones/35-cursos-bloques.sql` en el SQL Editor de Supabase (si falta, la pantalla del curso avisa).
Los cursos que ya existen se convierten solos la primera vez que alguien los abre (admin o estudiante): bienvenida, introducción, material, podcast,
RAC, lecturas (como botones), cuestionario y explicación pasan a ser pasos con bloques; las tablas antiguas no se tocan. Los borradores viejos también se convierten al leerlos.
En el reproductor de la persona, los pasos que vienen después de un quiz sin aprobar quedan bloqueados.

Qué se probó: tipos (`tsc`) y lint sin errores; pruebas aparte de la lógica pura (lector de preguntas pegadas, lectura segura de bloques, conversión de cursos antiguos,
`planDePublicacion` con cambios, mover un paso, quitar una sección); la migración 35 en un Postgres local (se puede correr dos veces, conserva las preguntas anteriores, acepta 6 opciones y rechaza 1 o 7).
**No se probó** con sesión de administrador (subidas de archivos, arrastres, publicar de verdad ni el reproductor con un curso real): conviene probarlo en un curso de prueba.

### Diseño del editor (prototipo `editor-curso.html`)
El editor sigue el prototipo: cabecera con estado, tarjetas «Visible en el catálogo» y «Miniatura», pestañas con íconos y contador, estructura con acciones al pasar el mouse
(renombrar la sección tocando su nombre, punto naranja en los pasos sin guardar, buscador), barra fija «Todo guardado / N cambios sin guardar», bloques de color con resumen y
plegado, zonas para soltar archivos, interruptores en el quiz y «Deshacer» al eliminar (sin ventana de confirmación). Estilos en `src/styles/editor-curso.module.css`.
Diferencias a propósito: el bloque «Actividad calificada» elige una actividad creada en la pestaña Actividades (rúbrica y nota viven ahí); «Datos del curso» solo tiene nombre, tema y descripción
(no existen categoría, dimensión, duración ni precio en la base); el botón con enlace ahora tiene «Abrir en una pestaña nueva».
