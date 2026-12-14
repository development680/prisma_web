-- 31. Beneficios de las modalidades de acompañamiento (Follower / Partner / Philanthropist Support).
--   * membership_picks: los e-books que una persona con Follower Support elige cada mes (cupo de 2).
--     Solo la escribe el servidor (con la service role) después de comprobar el cupo; la persona solo lee los suyos.
--   * beneficio_solicitudes: lo que pide un miembro como beneficio (descuento de diplomado o congreso, homenaje In Memoriam,
--     reconocimientos, CVLAC, Banco de Expertos). El equipo de PENSER las revisa en el panel admin y cambia su estado.
-- Se puede ejecutar más de una vez sin problema.

create table if not exists public.membership_picks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  libro_id text not null check (char_length(libro_id) between 1 and 80),
  periodo date not null,                       -- primer día del mes en que se eligió
  created_at timestamptz not null default now(),
  unique (user_id, libro_id, periodo)
);
create index if not exists membership_picks_user_periodo on public.membership_picks (user_id, periodo);

alter table public.membership_picks enable row level security;
drop policy if exists "membership_picks_select_own" on public.membership_picks;
create policy "membership_picks_select_own" on public.membership_picks
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create table if not exists public.beneficio_solicitudes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in (
    'descuento_diplomado', 'descuento_congreso', 'in_memoriam', 'estudiante_destacado',
    'profesor_destacado', 'toda_una_vida', 'cvlac', 'banco_expertos'
  )),
  plan text,                                   -- modalidad que tenía al pedirlo
  nombre text not null check (char_length(nombre) between 1 and 160),   -- a quién se postula (o su propio nombre)
  detalle text not null check (char_length(detalle) between 1 and 2000),
  contacto text check (contacto is null or char_length(contacto) <= 160),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'en_revision', 'aprobada', 'rechazada')),
  respuesta text check (respuesta is null or char_length(respuesta) <= 2000),   -- código de descuento o nota del equipo
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists beneficio_solicitudes_user on public.beneficio_solicitudes (user_id, created_at desc);
create index if not exists beneficio_solicitudes_estado on public.beneficio_solicitudes (estado, created_at desc);

alter table public.beneficio_solicitudes enable row level security;
drop policy if exists "beneficio_solicitudes_select" on public.beneficio_solicitudes;
create policy "beneficio_solicitudes_select" on public.beneficio_solicitudes
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "beneficio_solicitudes_admin_update" on public.beneficio_solicitudes;
create policy "beneficio_solicitudes_admin_update" on public.beneficio_solicitudes
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
-- Crear una solicitud lo hace solo el servidor (comprueba que sea miembro y el límite de su modalidad).
