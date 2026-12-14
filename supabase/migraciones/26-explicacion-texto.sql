-- 26. La "Explicación de las respuestas" de cada unidad es un texto con formato
-- (negrita, listas, justificado...), no un enlace. Se guarda ya limpio (solo etiquetas permitidas).
-- Se puede ejecutar más de una vez sin problema.
alter table public.course_lessons add column if not exists explanation_html text not null default '';

-- Miniatura del curso (la imagen de su tarjeta en la lista de cursos).
alter table public.courses add column if not exists thumbnail_url text;
