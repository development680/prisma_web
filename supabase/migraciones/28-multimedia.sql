-- 28. Contenido de Podcast, Empoderamiento y Global Education (PRISMA fácil).
-- Antes se cargaba editando un archivo de código; ahora se carga desde el panel admin de PRISMA
-- («Podcast y videos»). Cada fila es un video, un episodio o un contenido.
-- Se puede ejecutar más de una vez sin problema.
create table if not exists public.multimedia_items (
  id uuid primary key default gen_random_uuid(),
  seccion text not null check (seccion in ('podcast', 'empoderamiento', 'global-education')),
  titulo text not null check (char_length(titulo) between 1 and 200),
  descripcion text not null default '' check (char_length(descripcion) <= 2000),
  serie text check (serie is null or char_length(serie) <= 120),
  duracion text check (duracion is null or char_length(duracion) <= 40),
  imagen_url text,
  -- youtube = enlace de YouTube · audio = archivo subido o enlace directo a un mp3 ·
  -- spotify = episodio de Spotify · enlace = una página externa
  tipo text not null check (tipo in ('youtube', 'audio', 'spotify', 'enlace')),
  url text not null,
  position integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists multimedia_items_seccion_idx on public.multimedia_items (seccion, position);

alter table public.multimedia_items enable row level security;

-- Las personas con sesión solo ven lo publicado; administración ve y edita todo.
drop policy if exists "multimedia_select_publicado" on public.multimedia_items;
create policy "multimedia_select_publicado"
  on public.multimedia_items for select
  using (published and auth.role() = 'authenticated');

drop policy if exists "multimedia_admin_all" on public.multimedia_items;
create policy "multimedia_admin_all"
  on public.multimedia_items for all
  using (public.is_admin())
  with check (public.is_admin());
