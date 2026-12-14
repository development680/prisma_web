-- 35. Cursos con pasos y bloques libres (como el editor de PENSER).
-- Cada unidad pasa a ser una "sección" con pasos que la administración arma con bloques
-- (texto, imagen, video, audio, PDF, archivo, botón, cuestionario y actividad).
-- No se borra nada de lo anterior: los cursos que ya existen se convierten solos la primera vez
-- que alguien los abre (la unidad queda con sus pasos de siempre, ahora como bloques).
-- Se puede ejecutar más de una vez sin problema.

-- Pasos de cada sección. "blocks" guarda los bloques; en un cuestionario solo van los ajustes
-- (las preguntas y sus respuestas correctas viven en course_quiz_questions, que las personas no leen).
create table if not exists public.course_steps (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.course_lessons (id) on delete cascade,
  title text not null,
  position integer not null default 0,
  blocks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint course_steps_blocks_lista check (jsonb_typeof(blocks) = 'array')
);

create index if not exists course_steps_lesson_idx on public.course_steps (lesson_id, position);

alter table public.course_steps enable row level security;

drop policy if exists "course_steps_select_published" on public.course_steps;
create policy "course_steps_select_published"
  on public.course_steps for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.course_lessons l
      join public.courses c on c.id = l.course_id
      where l.id = course_steps.lesson_id and c.published
    )
  );

drop policy if exists "course_steps_admin_all" on public.course_steps;
create policy "course_steps_admin_all"
  on public.course_steps for all
  using (public.is_admin())
  with check (public.is_admin());

-- Marca las unidades que ya usan pasos y bloques (así lo anterior no vuelve a convertirse).
alter table public.course_lessons add column if not exists steps_ready boolean not null default false;

-- Las preguntas ahora pertenecen a un paso, pueden tener de 2 a 6 opciones y una explicación.
alter table public.course_quiz_questions add column if not exists step_id uuid references public.course_steps (id) on delete cascade;
alter table public.course_quiz_questions add column if not exists explanation text not null default '';
alter table public.course_quiz_questions drop constraint if exists course_quiz_options_cuatro;
alter table public.course_quiz_questions drop constraint if exists course_quiz_options_entre_dos_y_seis;
alter table public.course_quiz_questions
  add constraint course_quiz_options_entre_dos_y_seis
  check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6);
alter table public.course_quiz_questions drop constraint if exists course_quiz_questions_correct_index_check;
alter table public.course_quiz_questions drop constraint if exists course_quiz_correct_index_rango;
alter table public.course_quiz_questions
  add constraint course_quiz_correct_index_rango check (correct_index between 0 and 5);
create index if not exists course_quiz_questions_step_idx on public.course_quiz_questions (step_id, position);

-- Los intentos se cuentan por paso (si se borra el paso, se borran sus intentos).
alter table public.course_quiz_attempts add column if not exists step_id uuid references public.course_steps (id) on delete cascade;
create index if not exists course_quiz_attempts_step_idx on public.course_quiz_attempts (user_id, step_id);
