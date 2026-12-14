-- 23. Cursos con unidades y recursos (diseños instruccionales).
-- Cada curso tiene unidades (reutiliza course_lessons) y cada unidad tiene
-- recursos: videos (YouTube), audio/podcast, presentaciones, lecturas,
-- cuestionarios y enlaces (casi siempre a Google Drive). El progreso de cada
-- persona sigue siendo lesson_progress (una unidad terminada = una fila).
-- Se puede ejecutar más de una vez sin problema.

-- Los cursos nacen como borrador; solo se ven cuando se publican. Los 5 cursos
-- de ejemplo que ya existían (sin contenido real) quedan sin publicar.
alter table public.courses add column if not exists published boolean not null default false;

-- Texto corto que explica de qué trata cada unidad.
alter table public.course_lessons add column if not exists description text not null default '';

-- Solo los cursos publicados se ven (la administración ve todos).
drop policy if exists "courses_select_authenticated" on public.courses;
drop policy if exists "courses_select_published" on public.courses;
create policy "courses_select_published"
  on public.courses for select
  using (published or public.is_admin());

drop policy if exists "course_lessons_select_authenticated" on public.course_lessons;
drop policy if exists "course_lessons_select_published" on public.course_lessons;
create policy "course_lessons_select_published"
  on public.course_lessons for select
  using (
    public.is_admin()
    or exists (select 1 from public.courses c where c.id = course_lessons.course_id and c.published)
  );

-- Recursos de cada unidad.
create table if not exists public.course_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.course_lessons (id) on delete cascade,
  kind text not null check (kind in ('video', 'audio', 'presentacion', 'lectura', 'cuestionario', 'enlace')),
  title text not null,
  url text not null,
  description text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.course_resources enable row level security;

drop policy if exists "course_resources_select_published" on public.course_resources;
create policy "course_resources_select_published"
  on public.course_resources for select
  using (
    public.is_admin()
    or exists (
      select 1
      from public.course_lessons l
      join public.courses c on c.id = l.course_id
      where l.id = course_resources.lesson_id and c.published
    )
  );

drop policy if exists "course_resources_admin_all" on public.course_resources;
create policy "course_resources_admin_all"
  on public.course_resources for all
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists course_resources_lesson_position_idx
  on public.course_resources (lesson_id, position);
