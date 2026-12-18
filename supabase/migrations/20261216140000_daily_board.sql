-- The daily challenge's board: everyone's counted attempt of one Kyiv day, ranked by words found (a tie goes to the
-- longer best word, then to who finished first). Same rules as the other leaderboards: only public fields leave the
-- database, and people hidden from leaderboards are left out for everyone but themselves.
-- The big word is not in the reply, so the board never spoils today's word for someone who hasn't started.

/*
  p_day: a Kyiv date, today when null. Reply: {
    day, number (Daily #number), total: players,
    top: [{ place, name, avatar, score, me }] (the first p_limit, at most 50),
    me: { place, score, above: the next player's score or null, change: null } or null
  }
*/
create function public.daily_board(p_day date default null, p_limit int default 10)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with board as (
    select r.user_id, r.words_found as score,
      row_number() over (
        order by r.words_found desc,
          (select coalesce(max(length(w)), 0) from unnest(r.found_words) as f (w)) desc,
          r.played_at, r.user_id
      ) as place,
      coalesce(p.nickname, case when p.preferences ->> 'publicFirstName' = 'true' then p.first_name end) as name,
      p.avatar_path
    from public.word_builder_rounds r
    join public.profiles p on p.id = r.user_id
    where r.mode = 'daily' and r.daily_date = coalesce(p_day, public.kyiv_today())
      and (p.show_on_leaderboards or r.user_id = auth.uid())
  ),
  me as (select place, score from board where user_id = auth.uid())
  select jsonb_build_object(
    'day', coalesce(p_day, public.kyiv_today()),
    'number', public.daily_number(coalesce(p_day, public.kyiv_today())),
    'total', (select count(*) from board),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object('place', b.place, 'name', b.name, 'avatar', b.avatar_path, 'score', b.score,
        'me', b.user_id is not distinct from auth.uid()) order by b.place)
      from board b where b.place <= least(greatest(coalesce(p_limit, 10), 1), 50)
    ), '[]'::jsonb),
    'me', (select jsonb_build_object('place', m.place, 'score', m.score,
      'above', (select b.score from board b where b.place = m.place - 1), 'change', null) from me m)
  );
$$;

revoke execute on function public.daily_board(date, int) from public;
grant execute on function public.daily_board(date, int) to anon, authenticated;

-- "Delete my results" also removes the player's daily challenge attempts (their words are results too).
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
  delete from public.challenge_sessions where user_id = me;
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
end;
$$;

select private.record_migration('20261216140000_daily_board');
