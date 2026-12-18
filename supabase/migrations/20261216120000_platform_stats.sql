-- Platform numbers for the home page and the Statistics page: how many players, rounds, tests and words found.
-- Counting every row on each visit would get slow, so a summary row is refreshed every 10 minutes by pg_cron, and
-- visitors read only that row. Totals include rows sent later (they were really played); leaderboards still don't.

create table public.platform_stats (
  id boolean primary key default true check (id),
  players bigint not null default 0,
  rounds bigint not null default 0,
  tests bigint not null default 0,
  words_found bigint not null default 0,
  active_today bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.platform_stats enable row level security;
-- Nobody reads or writes the table directly: visitors use platform_summary(), the refresh runs as the owner.
revoke all on public.platform_stats from anon, authenticated;

insert into public.platform_stats default values;

-- Recounts the summary. Internal: run by pg_cron (and once below).
create function public.refresh_platform_stats()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.platform_stats set
    players = (select count(*) from public.profiles),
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

-- The summary, for anyone (signed out too).
create function public.platform_summary()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'players', players, 'rounds', rounds, 'tests', tests, 'words_found', words_found,
    'active_today', active_today, 'updated_at', updated_at
  )
  from public.platform_stats
  where id;
$$;

revoke execute on function public.platform_summary() from public;
grant execute on function public.platform_summary() to anon, authenticated;

select public.refresh_platform_stats();

-- Every 10 minutes, where pg_cron is available (it is on Supabase; enable it under Database → Extensions if this
-- says it isn't). Elsewhere (local tests) the summary is simply not refreshed.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('refresh-platform-stats', '*/10 * * * *', 'select public.refresh_platform_stats()');
  else
    raise notice 'pg_cron is not available: platform_stats will not refresh by itself';
  end if;
end;
$$;

select private.record_migration('20261216120000_platform_stats');
