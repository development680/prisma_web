-- "Avísame" de las secciones que todavía no tienen contenido (Podcast, Empoderamiento, etc.).
-- Cada persona guarda las suyas; la administración puede ver quién pidió aviso de qué.

create table if not exists public.section_notify (
  user_id uuid not null references auth.users(id) on delete cascade,
  section text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, section)
);

alter table public.section_notify enable row level security;

drop policy if exists "section_notify_select_own" on public.section_notify;
create policy "section_notify_select_own" on public.section_notify
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "section_notify_insert_own" on public.section_notify;
create policy "section_notify_insert_own" on public.section_notify
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "section_notify_delete_own" on public.section_notify;
create policy "section_notify_delete_own" on public.section_notify
  for delete to authenticated
  using (user_id = auth.uid());
