-- Guests in duels (Vadym: a friend opening a duel link had to make an account first). A guest is a Supabase anonymous
-- user (Authentication > Sign In / Providers > "Allow anonymous sign-ins"): the browser signs in without an email, so
-- the duel stays checked by the database exactly as for members (auth.uid(), the same turn functions and RLS).
-- A guest can only play duels they open by link. Everything else a member can do is closed to them here:
--   * no writes to their profile, saved words, results, reports or photos (restrictive policies below);
--   * they can't make, rematch or be put into a new duel, search players or invite (triggers on duels and player_lookups);
--   * no daily challenge or checked typing test (trigger on challenge_sessions and typing_runs);
--   * a Traps or Grammar run they start counts as a signed-out run (no user_id);
--   * they are hidden from leaderboards and leagues (show_on_leaderboards = false, which they can't change) and are
--     not counted as players in the platform totals.
-- Their name for the duel is set once with set_guest_name (the same name rule as first names).

alter table public.profiles add column is_guest boolean not null default false;

-- Whether the caller is a guest. Used by the policies below (so signed-in users may run it).
create function public.is_guest()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_guest from public.profiles p where p.id = auth.uid()), false);
$$;

revoke execute on function public.is_guest() from public, anon;
grant execute on function public.is_guest() to authenticated;

-- A new profile of an anonymous user is a guest's, hidden from leaderboards.
create function public.mark_guest()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.is_guest := coalesce((select u.is_anonymous from auth.users u where u.id = new.id), false);
  if new.is_guest then
    new.show_on_leaderboards := false;
  end if;
  return new;
end;
$$;

revoke execute on function public.mark_guest() from public, anon, authenticated;

create trigger mark_guest before insert on public.profiles
  for each row execute function public.mark_guest();

-- A guest who later turns their account into a real one (adds an email) is a member from then on.
create function public.guest_became_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set is_guest = false where id = new.id and is_guest;
  return new;
end;
$$;

revoke execute on function public.guest_became_member() from public, anon, authenticated;

create trigger guest_became_member after update of is_anonymous on auth.users
  for each row when (old.is_anonymous and not new.is_anonymous) execute function public.guest_became_member();

-- Guests write nothing directly.
create policy "Guests don't edit profiles" on public.profiles as restrictive
  for update to authenticated using (not (select public.is_guest())) with check (not (select public.is_guest()));
create policy "Guests don't add rounds" on public.word_builder_rounds as restrictive
  for insert to authenticated with check (not (select public.is_guest()));
create policy "Guests don't add tests" on public.typing_tests as restrictive
  for insert to authenticated with check (not (select public.is_guest()));
create policy "Guests don't save words" on public.saved_words as restrictive
  for insert to authenticated with check (not (select public.is_guest()));
create policy "Guests don't report questions" on public.grammar_question_reports as restrictive
  for insert to authenticated with check (not (select public.is_guest()));
create policy "Guests don't upload photos" on storage.objects as restrictive
  for insert to authenticated with check (not (select public.is_guest()));
create policy "Guests don't replace photos" on storage.objects as restrictive
  for update to authenticated using (not (select public.is_guest()));

-- Raises for a guest: the action is for members only.
create function public.members_only()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_guest() then
    raise exception 'members only' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.members_only() from public, anon, authenticated;

-- create_duel, rematch_duel: a guest makes no duel; nor is a guest put into one (a rematch).
create function public.no_guest_in_new_duel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_guest() or exists (select 1 from public.profiles p where p.id in (new.creator, new.opponent) and p.is_guest) then
    raise exception 'members only' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.no_guest_in_new_duel() from public, anon, authenticated;

create trigger no_guest_in_new_duel before insert on public.duels
  for each row execute function public.no_guest_in_new_duel();

-- find_players logs every search here first; invite_to_duel needs a duel the caller made (never a guest's).
create trigger members_only before insert on public.player_lookups
  for each row execute function public.members_only();

-- start_daily: the daily challenge is for members; a duel turn (duel_id set) is fine.
create trigger members_only before insert on public.challenge_sessions
  for each row when (new.duel_id is null) execute function public.members_only();

create trigger members_only before insert on public.typing_runs
  for each row execute function public.members_only();

-- A guest's Traps or Grammar run is a signed-out run.
create function public.guest_run_unnamed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is not null and public.is_guest() then
    new.user_id := null;
  end if;
  return new;
end;
$$;

revoke execute on function public.guest_run_unnamed() from public, anon, authenticated;

create trigger guest_run_unnamed before insert on public.traps_runs
  for each row execute function public.guest_run_unnamed();
create trigger guest_run_unnamed before insert on public.grammar_runs
  for each row execute function public.guest_run_unnamed();

-- The guest's name in the duel (null clears it). The first-name rule of profiles applies (a check constraint).
create function public.set_guest_name(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or not public.is_guest() then
    raise exception 'guests only' using errcode = '42501';
  end if;
  update public.profiles set first_name = nullif(regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g'), '') where id = me;
  return public.duel_name(me);
end;
$$;

revoke execute on function public.set_guest_name(text) from public, anon;
grant execute on function public.set_guest_name(text) to authenticated;

-- As in 20261218143000, and says whether the player is a guest.
create or replace function public.duel_name(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('name', coalesce(p.nickname, p.first_name), 'avatar', p.avatar_path, 'guest', p.is_guest)
  from public.profiles p where p.id = p_user;
$$;

-- As in 20261216120000, without guests among the players.
create or replace function public.refresh_platform_stats()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.platform_stats set
    players = (select count(*) from public.profiles where not is_guest),
    rounds = (select count(*) from public.word_builder_rounds),
    tests = (select count(*) from public.typing_tests),
    words_found = (select coalesce(sum(words_found), 0) from public.word_builder_rounds),
    active_today = (
      select count(distinct user_id) from (
        select user_id from public.word_builder_rounds where played_at >= now() - interval '1 day'
        union all
        select user_id from public.typing_tests where played_at >= now() - interval '1 day'
      ) recent
    ),
    updated_at = now()
  where id;
$$;

revoke execute on function public.refresh_platform_stats() from public, anon, authenticated;

select private.record_migration('20261218150000_duel_guests');
