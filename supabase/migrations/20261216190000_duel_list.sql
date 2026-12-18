-- Duel list: the duel record also says, for each duel, whether the viewer has played their turn, so the home page,
-- Word Builder and the profile can show "Your turn", "Waiting for Ann" or the result.

create or replace function public.my_duel_record()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select d as duel, public.duel_outcome(d) as outcome,
      case when d.creator = auth.uid() then 'creator' else 'opponent' end as role
    from public.duels d
    where auth.uid() in (d.creator, d.opponent)
  ),
  judged as (
    select m.duel, m.role, (m.duel).created_at as at,
      case when m.outcome is null then null when m.outcome = 'draw' then 'draw' when m.outcome = m.role then 'won' else 'lost' end as result
    from mine m
  )
  select jsonb_build_object(
    'won', (select count(*) from judged where result = 'won'),
    'lost', (select count(*) from judged where result = 'lost'),
    'drawn', (select count(*) from judged where result = 'draw'),
    'recent', coalesce((
      select jsonb_agg(item order by at desc) from (
        select j.at, jsonb_build_object(
          'id', (j.duel).id,
          'at', j.at,
          'opponent', public.public_name(case when j.role = 'creator' then (j.duel).opponent else (j.duel).creator end),
          'status', case
            when j.result is not null then 'done'
            when now() > public.duel_deadline(j.duel) then 'expired'
            when (j.duel).opponent is null then 'open'
            else 'ready'
          end,
          'outcome', j.result,
          -- Whether the viewer has played their turn: 'done', else 'playing' or 'ready' (or 'none' before joining).
          'my_turn', public.duel_side(case when j.role = 'creator' then (j.duel).creator_session else (j.duel).opponent_session end) ->> 'turn',
          'mine', case when j.result is not null then public.duel_side(case when j.role = 'creator' then (j.duel).creator_session else (j.duel).opponent_session end) -> 'score' end,
          'theirs', case when j.result is not null then public.duel_side(case when j.role = 'creator' then (j.duel).opponent_session else (j.duel).creator_session end) -> 'score' end
        ) as item
        from judged j
        order by j.at desc
        limit 10
      ) as latest
    ), '[]'::jsonb)
  );
$$;

select private.record_migration('20261216190000_duel_list');
