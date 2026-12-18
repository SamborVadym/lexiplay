-- Leaderboards: one public, read-only function that ranks players by their best result in a period.
-- Only rows that count are read (never `deferred`: sent later), only public fields leave the database (a name and
-- a photo, never an email, last name or user id), and people who hide themselves from leaderboards are left out for
-- everyone else (they still see their own rank).

-- Each player's best result in [p_since, p_until) on one board, with when they first reached it. Internal.
create function public.board_scores(p_game text, p_since timestamptz, p_until timestamptz, p_a int, p_b int)
returns table (user_id uuid, score numeric, achieved_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  (
    select distinct on (r.user_id) r.user_id, r.words_found::numeric, r.played_at
    from public.word_builder_rounds r
    where p_game = 'word-builder' and not r.deferred and r.words_found > 0
      and r.duration_minutes = p_a and r.min_word_length = p_b
      and r.played_at >= p_since and r.played_at < p_until
    order by r.user_id, r.words_found desc, r.played_at
  )
  union all
  (
    select distinct on (t.user_id) t.user_id, t.wpm, t.played_at
    from public.typing_tests t
    where p_game = 'typing-test' and not t.deferred and t.wpm > 0
      and t.duration_s = p_a
      and t.played_at >= p_since and t.played_at < p_until
    order by t.user_id, t.wpm desc, t.played_at
  )
$$;

revoke execute on function public.board_scores(text, timestamptz, timestamptz, int, int) from public, anon, authenticated;

-- Ranked players of one board as one viewer sees it: everyone who shows on leaderboards, plus the viewer. Internal.
create function public.board_ranking(p_game text, p_since timestamptz, p_until timestamptz, p_a int, p_b int, p_viewer uuid)
returns table (user_id uuid, score numeric, place bigint, name text, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.user_id, s.score,
    row_number() over (order by s.score desc, s.achieved_at, s.user_id),
    coalesce(p.nickname, case when p.preferences ->> 'publicFirstName' = 'true' then p.first_name end),
    p.avatar_path
  from public.board_scores(p_game, p_since, p_until, p_a, p_b) s
  join public.profiles p on p.id = s.user_id
  where p.show_on_leaderboards or s.user_id = p_viewer
$$;

revoke execute on function public.board_ranking(text, timestamptz, timestamptz, int, int, uuid) from public, anon, authenticated;

/*
  One board. p_game: 'word-builder' (p_a = round minutes 1/3/5, p_b = shortest word 3/4/5) or 'typing-test'
  (p_a = seconds 30/45/60). p_period: 'today' (since midnight UTC), 'week' (last 7 days) or 'all'.
  Reply: {
    total: players on the board,
    top: [{ place, name, avatar, score, me }] (the first p_limit, at most 50),
    me: { place, score, above: the next player's score or null, change: places gained in the last 7 days (all time
          only; null when you weren't on the board a week ago) } or null (signed out, or no result on this board)
  }
*/
create function public.leaderboard(p_game text, p_period text, p_a int, p_b int default 3, p_limit int default 10)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  viewer uuid := auth.uid();
  since timestamptz := case p_period
    when 'today' then date_trunc('day', now() at time zone 'utc') at time zone 'utc'
    when 'week' then now() - interval '7 days'
    when 'all' then '-infinity'::timestamptz
  end;
  shown int := least(greatest(coalesce(p_limit, 10), 1), 50);
  total bigint;
  top jsonb;
  my_place bigint;
  my_score numeric;
  above numeric;
  before bigint;
begin
  if since is null or p_game is null or p_game not in ('word-builder', 'typing-test') then
    raise exception 'unknown leaderboard' using errcode = '22023';
  end if;

  with board as (select * from public.board_ranking(p_game, since, 'infinity', p_a, p_b, viewer)),
  me as (select b.place, b.score from board b where b.user_id = viewer)
  select
    count(*),
    coalesce(jsonb_agg(jsonb_build_object('place', b.place, 'name', b.name, 'avatar', b.avatar_path, 'score', b.score,
      'me', b.user_id is not distinct from viewer) order by b.place) filter (where b.place <= shown), '[]'::jsonb),
    (select place from me),
    (select score from me),
    max(b.score) filter (where b.place = (select place from me) - 1)
  into total, top, my_place, my_score, above
  from board b;

  if my_place is null then
    return jsonb_build_object('total', total, 'top', top, 'me', null);
  end if;

  if p_period = 'all' then
    select r.place into before
    from public.board_ranking(p_game, '-infinity', now() - interval '7 days', p_a, p_b, viewer) r
    where r.user_id = viewer;
  end if;

  return jsonb_build_object('total', total, 'top', top, 'me', jsonb_build_object(
    'place', my_place,
    'score', my_score,
    'above', above,
    'change', before - my_place
  ));
end;
$$;

revoke execute on function public.leaderboard(text, text, int, int, int) from public;
grant execute on function public.leaderboard(text, text, int, int, int) to anon, authenticated;

comment on function public.leaderboard(text, text, int, int, int) is
  'Public leaderboard: best result per player, never rows sent later, never hidden players (except to themselves), only public names and photos.';

select private.record_migration('20261216100000_leaderboards');
