-- The platform is now called Sokeeable (it was Lexiplay). Nothing in the database was named after the platform
-- except the list of reserved nicknames, so "sokeeable" joins it ("lexiplay" stays reserved too, so nobody can
-- take the old name and look official). Keep in step with RESERVED_NICKNAMES in src/utils/identity.ts.

alter table public.profiles drop constraint profiles_nickname_reserved;

alter table public.profiles
  add constraint profiles_nickname_reserved check (
    nickname is null or lower(nickname) not in (
      'admin', 'administrator', 'moderator', 'mod', 'support', 'help', 'staff', 'team', 'official', 'system',
      'root', 'owner', 'teacher', 'lexiplay', 'sokeeable', 'anonymous', 'player', 'null', 'undefined', 'гравець',
      'адмін', 'адміністратор', 'модератор', 'підтримка', 'вчитель'
    )
  ) not valid;

create or replace function public.nickname_available(p_nickname text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  n text := btrim(coalesce(p_nickname, ''));
  me uuid := auth.uid();
begin
  -- The same rules as profiles_nickname_format and profiles_nickname_reserved (and src/utils/identity.ts).
  if n !~ '^[A-Za-z0-9_.А-ЩЬЮЯЄІЇҐа-щьюяєіїґ-]{3,20}$' then
    return false;
  end if;
  if lower(n) in (
    'admin', 'administrator', 'moderator', 'mod', 'support', 'help', 'staff', 'team', 'official', 'system',
    'root', 'owner', 'teacher', 'lexiplay', 'sokeeable', 'anonymous', 'player', 'null', 'undefined', 'гравець',
    'адмін', 'адміністратор', 'модератор', 'підтримка', 'вчитель'
  ) then
    return false;
  end if;
  return not exists (
    select 1 from public.profiles p where lower(p.nickname) = lower(n) and p.id is distinct from me
  ) and not exists (
    select 1 from public.nickname_holds h where h.nickname = lower(n) and h.user_id is distinct from me and h.until > now()
  );
end;
$$;

select private.record_migration('20261218170000_sokeeable_name');
