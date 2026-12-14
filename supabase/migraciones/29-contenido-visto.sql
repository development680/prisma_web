-- 29. «Recién llegado» de la pantalla de Inicio: qué novedades ya vio cada persona.
-- Se guarda una fila por persona y contenido (el id es texto porque mezcla cursos, e-books,
-- juegos y eventos). Se puede ejecutar más de una vez sin problema.
create table if not exists public.contenido_visto (
  user_id uuid not null references auth.users(id) on delete cascade,
  contenido_id text not null check (char_length(contenido_id) between 1 and 80),
  created_at timestamptz not null default now(),
  primary key (user_id, contenido_id)
);

alter table public.contenido_visto enable row level security;

drop policy if exists "contenido_visto_select_own" on public.contenido_visto;
create policy "contenido_visto_select_own" on public.contenido_visto
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "contenido_visto_insert_own" on public.contenido_visto;
create policy "contenido_visto_insert_own" on public.contenido_visto
  for insert to authenticated
  with check (user_id = auth.uid());
