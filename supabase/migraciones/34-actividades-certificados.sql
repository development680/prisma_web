-- 34. Actividades calificadas, entregas y certificados de los cursos (igual que en el panel de PENSER, adaptado a PRISMA).
-- · course_activities: las actividades de cada curso, con su rúbrica (criterios con 5 niveles de 5 a 1).
-- · course_submissions: lo que entrega cada persona y su calificación (con IA o a mano).
-- · certificates: certificados emitidos (solos al aprobar todo, o a mano desde el panel).
-- Las entregas y los certificados SOLO los escribe el servidor (llave de servicio): nadie puede ponerse una nota ni un
-- certificado desde el navegador. Los archivos entregados van a un bucket privado «entregas» (se crea al primer uso).
-- Se puede ejecutar más de una vez sin problema.

-- ---------- Actividades ----------
create table if not exists public.course_activities (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  tipo text not null default 'documento' check (tipo in ('documento', 'video')),
  consigna text not null default '' check (char_length(consigna) <= 4000),
  -- [{ "nombre": "Claridad", "niveles": ["nivel 5", "nivel 4", "nivel 3", "nivel 2", "nivel 1"] }, …]
  criterios jsonb not null default '[]'::jsonb,
  nota_aprobacion integer not null default 20 check (nota_aprobacion >= 0),
  max_intentos integer not null default 3 check (max_intentos >= 0), -- 0 = ilimitados
  usa_ia boolean not null default false,
  position integer not null default 0,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists course_activities_curso_idx on public.course_activities (course_id, position);

alter table public.course_activities enable row level security;

-- Las personas ven las actividades activas de los cursos publicados; la administración ve todo.
drop policy if exists "course_activities_select" on public.course_activities;
create policy "course_activities_select"
  on public.course_activities for select
  using (
    public.is_admin()
    or (activa and exists (select 1 from public.courses c where c.id = course_id and c.published))
  );

drop policy if exists "course_activities_admin_all" on public.course_activities;
create policy "course_activities_admin_all"
  on public.course_activities for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- Entregas ----------
create table if not exists public.course_submissions (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.course_activities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  intento integer not null check (intento >= 1),
  archivo_path text,        -- bucket «entregas» (documentos)
  archivo_nombre text,
  enlace text,              -- https://… (videos)
  estado text not null default 'en_revision' check (estado in ('en_revision', 'calificada')),
  origen text check (origen in ('ia', 'manual')),
  -- { "criterios": [{ "nombre", "nota", "comentario" }], "fortalezas": [..], "mejoras": [..], "retroalimentacion": "…" }
  evaluacion jsonb,
  puntaje integer,
  aprobada boolean,
  calificada_en timestamptz,
  calificada_por uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (activity_id, user_id, intento)
);

-- Una sola entrega «en revisión» por persona y actividad (lo hace valer la base, aunque se entregue dos veces a la vez).
create unique index if not exists course_submissions_una_en_revision
  on public.course_submissions (activity_id, user_id) where estado = 'en_revision';
create index if not exists course_submissions_estado_idx on public.course_submissions (estado, created_at desc);
create index if not exists course_submissions_user_idx on public.course_submissions (user_id);

alter table public.course_submissions enable row level security;

drop policy if exists "course_submissions_select_own" on public.course_submissions;
create policy "course_submissions_select_own"
  on public.course_submissions for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------- Certificados ----------
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  codigo text not null unique,
  nombre text not null,          -- el nombre tal como quedó en el certificado
  curso_titulo text not null,    -- el título del curso al emitirlo
  origen text not null default 'automatico' check (origen in ('automatico', 'manual')),
  emitido_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create index if not exists certificates_course_idx on public.certificates (course_id);

alter table public.certificates enable row level security;

drop policy if exists "certificates_select_own" on public.certificates;
create policy "certificates_select_own"
  on public.certificates for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());
