-- Leagues like Duolingo's: ten tiers instead of four, promotion and demotion zones that depend on the tier and the group's
-- size, an end-of-week result each player sees once, and the points needed to reach the promotion zone or leave the
-- demotion zone. Points are still worked out on the server from live, checked results whenever they are read.
--
-- Tiers, lowest first: 0 Bronze, 1 Silver, 2 Gold, 3 Sapphire, 4 Ruby, 5 Emerald, 6 Amethyst, 7 Pearl, 8 Obsidian,
-- 9 Diamond. The numbers of the old tiers stay, so a player who was in the old Diamond (3) is now in Sapphire, three
-- tiers into the new ladder.
--
-- In a full group of 30: Bronze moves the top 20 up, Silver 15, Gold 10, Sapphire to Pearl 7, Obsidian 5, Diamond none.
-- Every tier but Bronze moves the bottom 5 down. A smaller group moves the same share (rounded up), and a place is never
-- in both zones.

alter table public.league_members drop constraint if exists league_members_tier_check;
alter table public.league_members add constraint league_members_tier_check check (tier between 0 and 9);
alter table public.league_history drop constraint if exists league_history_tier_check;
alter table public.league_history add constraint league_history_tier_check check (tier between 0 and 9);

-- Whether the player has seen how the week ended (the results dialog shows once). Weeks that ended before this are seen.
alter table public.league_history add column seen boolean not null default false;
update public.league_history set seen = true;

-- How many places of a group move up at the week's end.
create function public.league_promote_count(p_tier int, p_size int)
returns int
language sql
immutable
set search_path = ''
as $$
  select case
    when p_tier >= 9 or p_size <= 0 then 0
    else least(p_size, ceil(p_size * (array[20, 15, 10, 7, 7, 7, 7, 7, 5])[p_tier + 1] / 30.0)::int)
  end;
$$;

-- How many places of a group move down at the week's end: none in Bronze, never a place that moves up.
create function public.league_demote_count(p_tier int, p_size int)
returns int
language sql
immutable
set search_path = ''
as $$
  select case
    when p_tier <= 0 or p_size <= 0 then 0
    else greatest(0, least(p_size - public.league_promote_count(p_tier, p_size), ceil(p_size * 5 / 30.0)::int))
  end;
$$;

-- How a place ends a week: up in the promotion zone (only with points), down in the demotion zone, else stay.
create or replace function public.league_move(p_tier int, p_place int, p_size int, p_points int)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_place <= public.league_promote_count(p_tier, p_size) and p_points > 0 then 'up'
    when p_place > p_size - public.league_demote_count(p_tier, p_size) then 'down'
    else 'stay'
  end;
$$;

revoke execute on function public.league_promote_count(int, int), public.league_demote_count(int, int)
  from public, anon, authenticated;

/*
  The caller's league this week:
  { week, ends_at, points, hidden, tier (null before joining), place, size, promote, demote, to_promotion, to_safety,
    group: [{ name, avatar, points, place, me }], history: [{ week, tier, place, points, move }] (last 8 weeks),
    result: { week, tier, place, points, move, size } or null }
  promote / demote: how many places move up or down in this group. to_promotion: points needed to reach the promotion
  zone (null when in it, or in Diamond). to_safety: points needed to leave the demotion zone (null when not in it).
  result: how last week ended, until the player has seen it (see_league_result).
*/
create or replace function public.my_league()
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
  up_count int := 0;
  down_count int := 0;
  promote_cutoff int;
  safe_cutoff int;
  board jsonb;
  last_result jsonb;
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
    -- One calculation for the player's own group.
    with g as materialized (
      select s.user_id, s.points, s.place, s.size
      from public.league_standings(w, member.tier::int, member.group_no) s
    ),
    mine_row as (
      select g.place, g.size, public.league_promote_count(member.tier, g.size) as up_n,
        public.league_demote_count(member.tier, g.size) as down_n
      from g where g.user_id = me
    )
    select r.place, r.size, r.up_n, r.down_n,
      (select g.points from g where g.place = r.up_n),
      (select g.points from g where g.place = r.size - r.down_n),
      (select jsonb_agg(jsonb_build_object(
          'name', public.public_name(g.user_id) -> 'name',
          'avatar', public.public_name(g.user_id) -> 'avatar',
          'points', g.points,
          'place', g.place,
          'me', g.user_id = me
        ) order by g.place)
       from g join public.profiles p on p.id = g.user_id
       where p.show_on_leaderboards or g.user_id = me)
    into my_place, my_size, up_count, down_count, promote_cutoff, safe_cutoff, board
    from mine_row r;
  end if;
  -- How last week ended, until the player has seen it; size is how many were in their group.
  select jsonb_build_object('week', h.week, 'tier', h.tier, 'place', h.place, 'points', h.points, 'move', h.move,
      'size', (select count(*) from public.league_members m
               where m.week = h.week and (m.tier, m.group_no) = (select x.tier, x.group_no from public.league_members x
                                                                  where x.week = h.week and x.user_id = me)))
  into last_result
  from public.league_history h
  where h.user_id = me and not h.seen and h.week = w - 7;
  return jsonb_build_object(
    'week', w,
    'ends_at', ((w + 7)::timestamp at time zone 'Europe/Kyiv'),
    'points', mine,
    'hidden', not coalesce(shown, false),
    'tier', member.tier,
    'place', my_place,
    'size', my_size,
    'promote', up_count,
    'demote', down_count,
    'to_promotion', case when member.tier < 9 and my_place > up_count then promote_cutoff - mine + 1 end,
    'to_safety', case when down_count > 0 and my_place > my_size - down_count then safe_cutoff - mine + 1 end,
    'group', coalesce(board, '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('week', h.week, 'tier', h.tier, 'place', h.place, 'points', h.points, 'move', h.move) order by h.week desc)
      from (select * from public.league_history where user_id = me order by week desc limit 8) as h
    ), '[]'::jsonb),
    'result', last_result
  );
end;
$$;

revoke execute on function public.my_league() from public, anon;
grant execute on function public.my_league() to authenticated;

-- Marks how one week ended as seen, so the results dialog doesn't show again.
create function public.see_league_result(p_week date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  update public.league_history set seen = true where user_id = auth.uid() and week = p_week;
end;
$$;

revoke execute on function public.see_league_result(date) from public, anon;
grant execute on function public.see_league_result(date) to authenticated;

select private.record_migration('20261219153000_league_tiers');
