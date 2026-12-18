-- Weekly leagues. Each week (Monday to Sunday, Kyiv time) a player who shows on leaderboards and scores points joins a
-- league of up to 30 people at their tier: 0 Bronze, 1 Silver, 2 Gold, 3 Diamond. Points come from that week's live
-- results (words found in Word Builder, typing tests scored by speed and accuracy), at most 300 a day. When the week
-- is over, the top 5 of each group move up a tier and the bottom 5 move down; everyone else stays.
-- Points are worked out from the results whenever they are read, never stored; only who is in which group and how
-- each week ended are kept.

-- The Monday (Kyiv) of the week a moment falls in.
create function public.kyiv_week(p_at timestamptz default now())
returns date
language sql
stable
set search_path = ''
as $$
  select date_trunc('week', (p_at at time zone 'Europe/Kyiv'))::date;
$$;

-- One player's points in one week: each Kyiv day's live results, capped at 300 a day.
create function public.league_points(p_user uuid, p_week date)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select (p_week::timestamp at time zone 'Europe/Kyiv') as since, ((p_week + 7)::timestamp at time zone 'Europe/Kyiv') as until
  ),
  scored as (
    select (r.played_at at time zone 'Europe/Kyiv')::date as day, r.words_found::numeric as points
    from public.word_builder_rounds r, bounds b
    where r.user_id = p_user and not r.deferred and r.played_at >= b.since and r.played_at < b.until
    union all
    -- A typing test: speed times accuracy, a third of it (60 wpm at 95% is 19 points).
    select (t.played_at at time zone 'Europe/Kyiv')::date, floor(t.wpm * t.accuracy / 300)
    from public.typing_tests t, bounds b
    where t.user_id = p_user and not t.deferred and t.played_at >= b.since and t.played_at < b.until
  )
  select coalesce(sum(least(300, daily)), 0)::int
  from (select sum(points) as daily from scored group by day) as days;
$$;

create table public.league_members (
  week date not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  tier smallint not null check (tier between 0 and 3),
  group_no int not null check (group_no > 0),
  joined_at timestamptz not null default now(),
  primary key (week, user_id)
);

create index league_members_group on public.league_members (week, tier, group_no);

create table public.league_history (
  week date not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  tier smallint not null check (tier between 0 and 3),
  place int not null check (place > 0),
  points int not null check (points >= 0),
  move text not null check (move in ('up', 'down', 'stay')),
  primary key (week, user_id)
);

-- Players read their own rows (for "Download my data"); everything else goes through the functions below.
alter table public.league_members enable row level security;
alter table public.league_history enable row level security;
create policy "Read own league rows" on public.league_members for select to authenticated using (user_id = auth.uid());
create policy "Read own league history" on public.league_history for select to authenticated using (user_id = auth.uid());
revoke all on public.league_members, public.league_history from anon, authenticated;
grant select on public.league_members, public.league_history to authenticated;

-- Each group of one week ranked: most points first, then who joined first. Internal.
create function public.league_standings(p_week date)
returns table (user_id uuid, tier smallint, group_no int, points int, place int, size int)
language sql
stable
security definer
set search_path = ''
as $$
  select s.user_id, s.tier, s.group_no, s.points,
    (row_number() over (partition by s.tier, s.group_no order by s.points desc, s.joined_at))::int,
    (count(*) over (partition by s.tier, s.group_no))::int
  from (
    select m.user_id, m.tier, m.group_no, m.joined_at, public.league_points(m.user_id, p_week) as points
    from public.league_members m
    where m.week = p_week
  ) as s;
$$;

-- How a place ends a week: the top 5 move up (not from Diamond, and only with points), the bottom 5 down (not from
-- Bronze, and never someone in the top 5).
create function public.league_move(p_tier int, p_place int, p_size int, p_points int)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_place <= 5 and p_tier < 3 and p_points > 0 then 'up'
    when p_place > greatest(p_size - 5, 5) and p_tier > 0 then 'down'
    else 'stay'
  end;
$$;

-- Ends every finished week that isn't ended yet. Safe to run again. Run by pg_cron on Mondays, and by my_league.
create function public.settle_leagues()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  w date;
begin
  for w in
    select distinct m.week from public.league_members m
    where m.week < public.kyiv_week()
      and not exists (select 1 from public.league_history h where h.week = m.week and h.user_id = m.user_id)
  loop
    insert into public.league_history (week, user_id, tier, place, points, move)
    select w, s.user_id, s.tier, s.place, s.points, public.league_move(s.tier, s.place, s.size, s.points)
    from public.league_standings(w) s
    on conflict do nothing;
  end loop;
end;
$$;

-- Puts the player into this week's league, at the tier their last week left them in, in the first group of that tier
-- with room. Internal.
create function public.join_league(p_user uuid, p_week date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  last public.league_history;
  my_tier smallint := 0;
  free_group int;
begin
  select * into last from public.league_history where user_id = p_user order by week desc limit 1;
  if last.user_id is not null then
    my_tier := last.tier + case last.move when 'up' then 1 when 'down' then -1 else 0 end;
  end if;
  -- One player at a time per tier, so two can't both take the 30th place.
  perform pg_advisory_xact_lock(hashtext('league:' || p_week || ':' || my_tier));
  select m.group_no into free_group from public.league_members m
  where m.week = p_week and m.tier = my_tier
  group by m.group_no having count(*) < 30 order by m.group_no limit 1;
  if free_group is null then
    select coalesce(max(m.group_no), 0) + 1 into free_group from public.league_members m where m.week = p_week and m.tier = my_tier;
  end if;
  insert into public.league_members (week, user_id, tier, group_no) values (p_week, p_user, my_tier, free_group)
  on conflict do nothing;
end;
$$;

revoke execute on function public.league_points(uuid, date), public.league_standings(date), public.settle_leagues(),
  public.join_league(uuid, date) from public, anon, authenticated;
revoke execute on function public.league_move(int, int, int, int) from public, anon, authenticated;

/*
  The caller's league this week:
  { week, ends_at, points, hidden, tier (null before joining), place, size, promote, demote, to_promotion,
    group: [{ name, avatar, points, place, me }], history: [{ week, tier, place, points, move }] (last 8 weeks) }
  A player joins the week's league the first time they look with points; someone hidden from leaderboards sees only
  their points (hidden: true). promote / demote: how many places move up or down in this group.
*/
create function public.my_league()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  w date := public.kyiv_week();
  shown boolean;
  mine int;
  member public.league_members;
  my_place int;
  my_size int;
  cutoff int;
  board jsonb;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  perform public.settle_leagues();
  select p.show_on_leaderboards into shown from public.profiles p where p.id = me;
  mine := public.league_points(me, w);
  if coalesce(shown, false) and mine > 0 then
    perform public.join_league(me, w);
  end if;
  select * into member from public.league_members where week = w and user_id = me;
  if member.user_id is not null then
    select s.place, s.size into my_place, my_size from public.league_standings(w) s where s.user_id = me;
    select s.points into cutoff from public.league_standings(w) s
    where s.tier = member.tier and s.group_no = member.group_no and s.place = 5;
    select jsonb_agg(jsonb_build_object(
        'name', public.public_name(s.user_id) -> 'name',
        'avatar', public.public_name(s.user_id) -> 'avatar',
        'points', s.points,
        'place', s.place,
        'me', s.user_id = me
      ) order by s.place)
    into board
    from public.league_standings(w) s
    join public.profiles p on p.id = s.user_id
    where s.tier = member.tier and s.group_no = member.group_no and (p.show_on_leaderboards or s.user_id = me);
  end if;
  return jsonb_build_object(
    'week', w,
    'ends_at', ((w + 7)::timestamp at time zone 'Europe/Kyiv'),
    'points', mine,
    'hidden', not coalesce(shown, false),
    'tier', member.tier,
    'place', my_place,
    'size', my_size,
    'promote', case when member.tier < 3 then least(5, my_size) else 0 end,
    'demote', case when member.tier > 0 then greatest(0, my_size - greatest(my_size - 5, 5)) else 0 end,
    'to_promotion', case when member.tier < 3 and my_place > 5 then cutoff - mine + 1 end,
    'group', coalesce(board, '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('week', h.week, 'tier', h.tier, 'place', h.place, 'points', h.points, 'move', h.move) order by h.week desc)
      from (select * from public.league_history where user_id = me order by week desc limit 8) as h
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.my_league() from public, anon;
grant execute on function public.my_league() to authenticated;

-- Deleting your results also takes them out of the leagues, since league points are made from them.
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
  delete from public.league_history where user_id = me;
  delete from public.league_members where user_id = me;
  delete from public.collected_words where user_id = me;
  delete from public.challenge_sessions where user_id = me;
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
end;
$$;

-- Every hour on Mondays, where pg_cron is available, so last week ends soon after midnight in Kyiv (my_league also
-- ends it when someone looks).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('settle-leagues', '15 * * * 1', 'select public.settle_leagues()');
  else
    raise notice 'pg_cron is not available: leagues are settled when players open them';
  end if;
end;
$$;

select private.record_migration('20261216200000_weekly_leagues');
