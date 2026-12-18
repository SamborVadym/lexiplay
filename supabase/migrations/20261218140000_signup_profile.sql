-- Sign-up asks for almost everything the profile has: nickname (required), first and last name (optional), English
-- level, interface language, role, daily goal and whether to show on leaderboards. (The photo needs an account first.)
--
-- 1. nickname_available(): the sign-up form checks a nickname before it creates the account, signed out. It says only
--    whether the nickname could be taken now (valid, not reserved, nobody has it, not held for someone): nothing about
--    who has it.
-- 2. handle_new_user(): the new profile takes these values from the sign-up metadata. The metadata comes from the
--    person, so each value is used only when it passes the same rules as the app and the table; if the nickname was
--    taken meanwhile (or anything else is refused), the account is still created without the nickname and names,
--    and the app asks for a nickname after signing in.

create function public.nickname_available(p_nickname text)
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
    'root', 'owner', 'teacher', 'lexiplay', 'anonymous', 'player', 'null', 'undefined', 'гравець', 'адмін',
    'адміністратор', 'модератор', 'підтримка', 'вчитель'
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

revoke execute on function public.nickname_available(text) from public;
grant execute on function public.nickname_available(text) to anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  chosen_role text := meta ->> 'role';
  chosen_level text := meta ->> 'english_level';
  chosen_goal text := meta ->> 'daily_goal';
  nick text := nullif(btrim(coalesce(meta ->> 'nickname', '')), '');
  first text := nullif(regexp_replace(btrim(coalesce(meta ->> 'first_name', '')), '\s+', ' ', 'g'), '');
  last text := nullif(regexp_replace(btrim(coalesce(meta ->> 'last_name', '')), '\s+', ' ', 'g'), '');
  new_language text := case when meta ->> 'ui_language' in ('uk', 'en') then meta ->> 'ui_language' end;
  -- Shown unless the person said no (Google sign-ups and older forms send nothing).
  new_show boolean := coalesce(meta ->> 'show_on_leaderboards', '') <> 'false';
  new_role text;
  new_level text;
  new_preferences jsonb;
begin
  new_role := case when chosen_role in ('student', 'teacher') then chosen_role end;
  new_level := case
    when chosen_level in ('beginner', 'elementary', 'pre-intermediate', 'intermediate', 'upper-intermediate', 'advanced')
      then chosen_level
  end;
  -- The same values as the app's daily goal setting (DAILY_GOALS in src/utils/settings.ts).
  new_preferences := case when chosen_goal in ('1', '3', '5') then jsonb_build_object('dailyGoal', chosen_goal::int) else '{}'::jsonb end;
  begin
    insert into public.profiles (id, role, english_level, ui_language, preferences, show_on_leaderboards, nickname, first_name, last_name)
    values (new.id, new_role, new_level, new_language, new_preferences, new_show, nick, first, last);
  exception when unique_violation or check_violation then
    -- Taken meanwhile, held, or not allowed: the account is still made; the app asks for a nickname after sign-in.
    insert into public.profiles (id, role, english_level, ui_language, preferences, show_on_leaderboards)
    values (new.id, new_role, new_level, new_language, new_preferences, new_show);
  end;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

select private.record_migration('20261218140000_signup_profile');
