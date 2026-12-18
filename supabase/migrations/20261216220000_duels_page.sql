-- The "All duels" page: the caller's duels a page at a time, filtered, with their won / lost / drawn totals and how
-- many duels wait for their move (the "Your duels" card shows the totals and the latest 5 finished).

/*
  p_filter: 'all', 'waiting' (not decided yet, deadline not passed) or 'finished' (decided). Newest first.
  Reply: { won, lost, drawn, your_move, total (in this filter), items: [same items as my_duel_record] }.
*/
create function public.my_duels(p_filter text default 'all', p_limit int default 20, p_offset int default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_filter is null or p_filter not in ('all', 'waiting', 'finished') then
    raise exception 'unknown filter' using errcode = '22023';
  end if;
  return (
    with mine as (
      select d as duel, public.duel_outcome(d) as outcome,
        case when d.creator = me then 'creator' else 'opponent' end as role
      from public.duels d
      where me in (d.creator, d.opponent)
    ),
    judged as (
      select m.duel, m.role, (m.duel).created_at as at,
        case when m.outcome is null then null when m.outcome = 'draw' then 'draw' when m.outcome = m.role then 'won' else 'lost' end as result,
        public.duel_side(case when m.role = 'creator' then (m.duel).creator_session else (m.duel).opponent_session end) as my_side,
        public.duel_side(case when m.role = 'creator' then (m.duel).opponent_session else (m.duel).creator_session end) as their_side
      from mine m
    ),
    listed as (
      select j.*, case
          when j.result is not null then 'done'
          when now() > public.duel_deadline(j.duel) then 'expired'
          when (j.duel).opponent is null then 'open'
          else 'ready'
        end as status
      from judged j
    ),
    filtered as (
      select * from listed l
      where p_filter = 'all'
        or (p_filter = 'waiting' and l.status in ('open', 'ready'))
        or (p_filter = 'finished' and l.status = 'done')
    )
    select jsonb_build_object(
      'won', (select count(*) from listed where result = 'won'),
      'lost', (select count(*) from listed where result = 'lost'),
      'drawn', (select count(*) from listed where result = 'draw'),
      'your_move', (select count(*) from listed where status in ('open', 'ready') and coalesce(my_side ->> 'turn', '') <> 'done'),
      'total', (select count(*) from filtered),
      'items', coalesce((
        select jsonb_agg(item order by at desc) from (
          select f.at, jsonb_build_object(
            'id', (f.duel).id,
            'at', f.at,
            'opponent', public.public_name(case when f.role = 'creator' then (f.duel).opponent else (f.duel).creator end),
            'status', f.status,
            'outcome', f.result,
            'my_turn', f.my_side ->> 'turn',
            'mine', case when f.result is not null then f.my_side -> 'score' end,
            'theirs', case when f.result is not null then f.their_side -> 'score' end
          ) as item
          from filtered f
          order by f.at desc, (f.duel).id
          limit least(greatest(coalesce(p_limit, 20), 1), 50) offset greatest(coalesce(p_offset, 0), 0)
        ) as page
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke execute on function public.my_duels(text, int, int) from public, anon;
grant execute on function public.my_duels(text, int, int) to authenticated;

select private.record_migration('20261216220000_duels_page');
