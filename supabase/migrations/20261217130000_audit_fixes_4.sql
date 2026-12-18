-- Audit fixes, part 4: a freed nickname is held for 30 days, and "delete my results" also clears the seen grammar questions.
-- Run once in the SQL Editor.

-- A nickname someone gave up (renamed or removed) can't be taken by another person for 30 days, so nobody can pose as
-- them on old shared links or screenshots. The same person can take it back.
create table public.nickname_holds (
  nickname text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  until timestamptz not null
);
alter table public.nickname_holds enable row level security;
revoke all on public.nickname_holds from anon, authenticated;

create function public.hold_nickname()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.nickname is not null and (tg_op = 'INSERT' or new.nickname is distinct from old.nickname) then
    if exists (
      select 1 from public.nickname_holds h
      where h.nickname = lower(new.nickname) and h.user_id <> new.id and h.until > now()
    ) then
      raise exception 'nickname held' using errcode = '23505';
    end if;
    delete from public.nickname_holds where nickname = lower(new.nickname) and user_id = new.id;
  end if;
  if tg_op = 'UPDATE' and old.nickname is not null and new.nickname is distinct from old.nickname then
    insert into public.nickname_holds (nickname, user_id, until)
    values (lower(old.nickname), new.id, now() + interval '30 days')
    on conflict (nickname) do update set user_id = excluded.user_id, until = excluded.until;
  end if;
  return new;
end;
$$;

revoke execute on function public.hold_nickname() from public, anon, authenticated;

create trigger profiles_hold_nickname before insert or update of nickname on public.profiles
  for each row execute function public.hold_nickname();

-- Deleting your results also clears the grammar questions you have seen.
create or replace function public.delete_my_results()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from public.grammar_seen where user_id = me;
  delete from public.traps_runs where user_id = me;
  delete from public.league_history where user_id = me;
  delete from public.league_members where user_id = me;
  delete from public.collected_words where user_id = me;
  delete from public.challenge_sessions where user_id = me;
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
end;
$$;

select private.record_migration('20261217130000_audit_fixes_4');
