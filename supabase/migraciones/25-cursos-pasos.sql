-- 25. Cursos por pasos (como un programa en línea): bienvenida con imagen, pasos fijos
-- dentro de cada unidad y cuestionario de opción múltiple con nota mínima.
-- Se puede ejecutar más de una vez sin problema.

-- Imagen (y texto opcional) de bienvenida del curso.
alter table public.courses add column if not exists welcome_image_url text;
alter table public.courses add column if not exists welcome_text text not null default '';

-- Cada recurso pertenece a un paso de la unidad. Los que no tienen paso (null) se
-- muestran dentro de "Material de desarrollo".
alter table public.course_resources add column if not exists step text;
alter table public.course_resources drop constraint if exists course_resources_step_check;
alter table public.course_resources
  add constraint course_resources_step_check
  check (step is null or step in ('introduccion', 'material', 'podcast', 'rac', 'lecturas', 'explicacion'));

-- Preguntas del cuestionario de cada unidad (4 opciones: A, B, C, D).
-- Las respuestas correctas NO se pueden leer desde la app de las personas: solo la
-- administración (por RLS) y el servidor (que califica) acceden a esta tabla.
create table if not exists public.course_quiz_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.course_lessons (id) on delete cascade,
  position integer not null default 0,
  question text not null,
  options jsonb not null,
  correct_index integer not null check (correct_index between 0 and 3),
  created_at timestamptz not null default now(),
  constraint course_quiz_options_cuatro check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4)
);

alter table public.course_quiz_questions enable row level security;

drop policy if exists "course_quiz_questions_admin_all" on public.course_quiz_questions;
create policy "course_quiz_questions_admin_all"
  on public.course_quiz_questions for all
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists course_quiz_questions_lesson_idx
  on public.course_quiz_questions (lesson_id, position);

-- Intentos de cada persona. Solo el servidor los registra (no hay política de insertar):
-- así nadie puede marcarse como aprobado desde el navegador.
create table if not exists public.course_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.course_lessons (id) on delete cascade,
  correct integer not null,
  total integer not null,
  percent integer not null,
  passed boolean not null,
  created_at timestamptz not null default now()
);

alter table public.course_quiz_attempts enable row level security;

drop policy if exists "course_quiz_attempts_select_own" on public.course_quiz_attempts;
create policy "course_quiz_attempts_select_own"
  on public.course_quiz_attempts for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

create index if not exists course_quiz_attempts_user_lesson_idx
  on public.course_quiz_attempts (user_id, lesson_id);
