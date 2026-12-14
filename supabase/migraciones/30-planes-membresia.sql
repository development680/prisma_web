-- 30. Tres planes de membresía.
--   esencial : US$15 al mes, sin descuento por referidos.
--   plus     : US$20 al mes, US$5 menos por referido activo (hasta 2  -> mínimo US$10).
--   premium  : US$30 al mes, US$5 menos por referido activo (hasta 6  -> mínimo US$0).
-- La persona elige el plan al pagar; el plan queda guardado en su perfil y en cada pago.
-- Se puede ejecutar más de una vez sin problema.

alter table public.profiles add column if not exists membership_plan text not null default 'esencial';
alter table public.profiles drop constraint if exists profiles_membership_plan_check;
alter table public.profiles add constraint profiles_membership_plan_check check (membership_plan in ('esencial', 'plus', 'premium'));

-- El precio vigente ahora parte de US$15 (plan esencial) y puede llegar a 0 con el plan premium.
alter table public.profiles alter column membership_price set default 15.00;
update public.profiles set membership_price = 15.00 where membership_plan = 'esencial';

alter table public.membership_payments add column if not exists plan text;
alter table public.membership_payments drop constraint if exists membership_payments_plan_check;
alter table public.membership_payments add constraint membership_payments_plan_check check (plan is null or plan in ('esencial', 'plus', 'premium'));

-- El plan, como el precio, solo lo cambia el servidor (nunca la persona desde su perfil).
create or replace function public.protect_profile_privileged_columns()
returns trigger as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if new.role is distinct from old.role
     or new.has_membership is distinct from old.has_membership
     or new.membership_price is distinct from old.membership_price
     or new.membership_plan is distinct from old.membership_plan
     or new.membership_provider is distinct from old.membership_provider
     or new.membership_started_at is distinct from old.membership_started_at
     or new.membership_cancelled_at is distinct from old.membership_cancelled_at
     or new.membership_expires_at is distinct from old.membership_expires_at
     or new.trial_ends_at is distinct from old.trial_ends_at
     or new.referred_by is distinct from old.referred_by then
    raise exception 'No puedes modificar ese campo de tu perfil' using errcode = '42501';
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;
