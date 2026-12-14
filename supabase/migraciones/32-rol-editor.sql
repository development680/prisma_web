-- 32. Rol «editor_novedades» (igual que en el panel de PENSER).
-- Una persona con este rol entra al panel /admin pero SOLO ve y edita:
--   · Novedades (tabla novedades; las ofertas y el catálogo de libros con precios siguen siendo solo de administración)
--   · Podcast y videos (tabla multimedia_items)
-- El rol se guarda en profiles.role ('member' | 'admin' | 'editor_novedades'). Nadie puede cambiarse el rol a sí mismo:
-- el disparador protect_profile_privileged_columns ya bloquea esa columna a quien no es admin.
-- Se puede ejecutar más de una vez sin problema.

-- ¿La persona actual es editora? (se usa en las políticas de abajo)
create or replace function public.is_editor_novedades()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'editor_novedades'
  );
$$ language sql security definer stable set search_path = public;

-- Novedades: el editor escribe; lo que ven las personas no cambia.
drop policy if exists "novedades_editor_all" on public.novedades;
create policy "novedades_editor_all"
  on public.novedades for all
  using (public.is_editor_novedades())
  with check (public.is_editor_novedades());

-- Podcast y videos: el editor ve (también los borradores) y escribe.
drop policy if exists "multimedia_editor_all" on public.multimedia_items;
create policy "multimedia_editor_all"
  on public.multimedia_items for all
  using (public.is_editor_novedades())
  with check (public.is_editor_novedades());
