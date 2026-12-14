-- 27. Borrador de cada curso. En el panel se edita sobre el borrador; lo que ven las personas
-- (las tablas de siempre) solo cambia cuando se pulsa "Publicar".
-- Se puede ejecutar más de una vez sin problema.
create table if not exists public.course_drafts (
  course_id uuid primary key references public.courses (id) on delete cascade,
  doc jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

alter table public.course_drafts enable row level security;

drop policy if exists "course_drafts_admin_all" on public.course_drafts;
create policy "course_drafts_admin_all"
  on public.course_drafts for all
  using (public.is_admin())
  with check (public.is_admin());
