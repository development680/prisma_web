-- 33. Recursos (guías descargables) y Recordatorios (mensajes a las personas con campanita de avisos).
-- Se puede ejecutar más de una vez sin problema.

-- ============================================================
-- A. RECURSOS: biblioteca de guías y plantillas descargables
-- ============================================================
create table if not exists public.recursos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descripcion text not null default '',
  categoria text not null default 'General',
  formato text not null default 'pdf' check (formato in ('pdf', 'word', 'excel', 'texto')),
  archivo_path text not null,            -- ruta en el bucket PRIVADO «recursos» (nunca se expone; se entrega un enlace temporal)
  archivo_nombre text not null,          -- nombre con el que se descarga
  archivo_bytes bigint,
  portada_url text,                      -- imagen opcional (bucket público «cursos», carpeta recurso-portada)
  solo_miembros boolean not null default false,
  position integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists recursos_lista_idx on public.recursos (published, position, created_at desc);

alter table public.recursos enable row level security;

-- Las personas ven lo publicado (con cuenta o sin ella: solo es el listado); administración ve y edita todo.
-- El archivo en sí vive en un bucket privado y solo sale por /api/recursos/<id>/descargar.
drop policy if exists "recursos_select_publicado" on public.recursos;
create policy "recursos_select_publicado"
  on public.recursos for select
  using (published or public.is_admin());

drop policy if exists "recursos_admin_all" on public.recursos;
create policy "recursos_admin_all"
  on public.recursos for all
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================
-- B. NOTIFICACIONES: lo que ve cada persona en la campanita
-- ============================================================
create table if not exists public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null default 'aviso',    -- 'recordatorio' | 'compra' | 'beneficio' | 'aviso'
  titulo text not null,
  cuerpo text not null default '',
  enlace_url text,
  leida boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notificaciones_user_idx on public.notificaciones (user_id, created_at desc);
create index if not exists notificaciones_sin_leer_idx on public.notificaciones (user_id) where not leida;

alter table public.notificaciones enable row level security;

drop policy if exists "notificaciones_select_own" on public.notificaciones;
create policy "notificaciones_select_own"
  on public.notificaciones for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "notificaciones_update_own" on public.notificaciones;
create policy "notificaciones_update_own"
  on public.notificaciones for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "notificaciones_delete_own" on public.notificaciones;
create policy "notificaciones_delete_own"
  on public.notificaciones for delete
  to authenticated
  using (user_id = auth.uid());

-- Nadie crea notificaciones desde el navegador (no hay política de insertar: solo el servidor) y la persona
-- solo puede cambiar si la leyó; el texto y el enlace no se tocan.
revoke update on public.notificaciones from authenticated, anon;
grant update (leida) on public.notificaciones to authenticated;

-- ============================================================
-- C. RECORDATORIOS: mensajes que escribe el equipo
-- ============================================================
create table if not exists public.recordatorios (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  cuerpo text not null default '',
  enlace_url text,
  audiencia text not null default 'todos' check (audiencia in ('todos', 'miembros', 'cursos')),
  cursos uuid[] not null default '{}',   -- solo si audiencia = 'cursos': quienes ya empezaron alguno de esos cursos
  enviar_en timestamptz not null default now(),
  enviado boolean not null default false,
  enviado_en timestamptz,
  usuarios_enviados integer not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists recordatorios_pendientes_idx on public.recordatorios (enviar_en) where not enviado;

alter table public.recordatorios enable row level security;

drop policy if exists "recordatorios_admin_all" on public.recordatorios;
create policy "recordatorios_admin_all"
  on public.recordatorios for all
  using (public.is_admin())
  with check (public.is_admin());

-- Envía UN recordatorio: lo reclama de forma atómica (si dos procesos lo intentan a la vez, solo uno lo logra) y crea
-- una notificación por cada persona de la audiencia. Devuelve cuántas personas lo recibieron, o -1 si ya estaba enviado.
create or replace function public.enviar_recordatorio(p_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.recordatorios%rowtype;
  n integer;
begin
  update public.recordatorios
     set enviado = true, enviado_en = now()
   where id = p_id and not enviado
  returning * into r;
  if not found then
    return -1;
  end if;

  insert into public.notificaciones (user_id, tipo, titulo, cuerpo, enlace_url)
  select p.id, 'recordatorio', r.titulo, r.cuerpo, r.enlace_url
    from public.profiles p
   where case r.audiencia
           when 'todos' then true
           when 'miembros' then p.has_membership
           else exists (
             select 1
               from public.lesson_progress lp
               join public.course_lessons l on l.id = lp.lesson_id
              where lp.user_id = p.id and l.course_id = any (r.cursos)
           )
         end;
  get diagnostics n = row_count;

  update public.recordatorios set usuarios_enviados = n where id = p_id;
  return n;
end;
$$;

-- Envía todos los programados que ya llegaron a su hora.
create or replace function public.enviar_recordatorios_vencidos()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  x uuid;
  total integer := 0;
begin
  for x in select id from public.recordatorios where not enviado and enviar_en <= now() order by enviar_en limit 20 loop
    if public.enviar_recordatorio(x) >= 0 then
      total := total + 1;
    end if;
  end loop;
  return total;
end;
$$;

-- Solo el servidor (service role) las llama: el navegador no puede enviar mensajes a todo el mundo.
revoke execute on function public.enviar_recordatorio(uuid) from public, anon, authenticated;
revoke execute on function public.enviar_recordatorios_vencidos() from public, anon, authenticated;
grant execute on function public.enviar_recordatorio(uuid) to service_role;
grant execute on function public.enviar_recordatorios_vencidos() to service_role;

-- Si el proyecto tiene pg_cron, los programados salen cada 5 minutos aunque nadie esté en el sitio. Si no lo tiene,
-- el sitio los envía solo, la próxima vez que alguien abre la campanita o el panel de recordatorios.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('prisma-recordatorios', '*/5 * * * *', 'select public.enviar_recordatorios_vencidos()');
  end if;
exception when others then
  raise notice 'No se pudo programar pg_cron (%): los recordatorios se enviarán desde el sitio.', sqlerrm;
end;
$$;
