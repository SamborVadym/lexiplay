-- Duel results: who won (also when a turn wasn't played in time), a rematch, and each player's duel record.
-- A duel's outcome is worked out whenever it is read, from its turns and its deadline, so no scheduled job is needed:
-- once the deadline has passed, a player who played beats one who didn't, and a duel nobody played has no result.

alter table public.duels add column rematch_of uuid references public.duels (id) on delete set null;
create unique index duels_one_rematch on public.duels (rematch_of) where rematch_of is not null;
grant select (rematch_of) on public.duels to authenticated;

-- 'creator', 'opponent' or 'draw' once decided; null while turns can still be played or when nobody played.
create function public.duel_outcome(d public.duels)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  a jsonb := public.duel_side(d.creator_session);
  b jsonb := case when d.opponent is null then jsonb_build_object('turn', 'none') else public.duel_side(d.opponent_session) end;
  a_done boolean := a ->> 'turn' = 'done';
  b_done boolean := b ->> 'turn' = 'done';
begin
  if a_done and b_done then
    return case
      when (a ->> 'score')::int <> (b ->> 'score')::int then
        case when (a ->> 'score')::int > (b ->> 'score')::int then 'creator' else 'opponent' end
      when (a ->> 'longest')::int <> (b ->> 'longest')::int then
        case when (a ->> 'longest')::int > (b ->> 'longest')::int then 'creator' else 'opponent' end
      else 'draw'
    end;
  end if;
  -- Past the deadline (and no turn still running), a player who played beats one who didn't.
  if now() > public.duel_deadline(d) and d.opponent is not null and a ->> 'turn' <> 'playing' and b ->> 'turn' <> 'playing' then
    if a_done then return 'creator'; end if;
    if b_done then return 'opponent'; end if;
  end if;
  return null;
end;
$$;

revoke execute on function public.duel_outcome(public.duels) from public, anon, authenticated;

/*
  As before, plus: status 'done' also when a turn wasn't played in time (the one who played wins), and
  rematch: the id of this duel's rematch, if there is one.
*/
create or replace function public.get_duel(p_duel uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  d public.duels;
  me uuid := auth.uid();
  role text;
  a jsonb;
  b jsonb;
  mine jsonb;
  theirs jsonb;
  outcome text;
  status text;
  winner text;
begin
  select * into d from public.duels where id = p_duel;
  if d.id is null then
    return null;
  end if;
  role := case when me = d.creator then 'creator' when me = d.opponent then 'opponent' end;
  a := public.duel_side(d.creator_session);
  b := case when d.opponent is null then jsonb_build_object('turn', 'none') else public.duel_side(d.opponent_session) end;
  outcome := public.duel_outcome(d);
  status := case
    when outcome is not null then 'done'
    when now() > public.duel_deadline(d) then 'expired'
    when d.opponent is null then 'open'
    else 'ready'
  end;
  mine := case role when 'creator' then a when 'opponent' then b end;
  theirs := case role when 'creator' then b when 'opponent' then a end;
  winner := outcome;
  if role is not null and outcome is not null and outcome <> 'draw' then
    winner := case when outcome = role then 'me' else 'them' end;
  end if;
  -- Until the duel is decided, the other side shows only whether it has played.
  if outcome is null and theirs is not null then
    theirs := jsonb_build_object('turn', theirs ->> 'turn');
  end if;
  return jsonb_build_object(
    'id', d.id,
    'status', status,
    'me', role,
    'deadline', public.duel_deadline(d),
    'creator', public.public_name(d.creator),
    'opponent', case when d.opponent is not null then public.public_name(d.opponent) end,
    'mine', mine,
    'theirs', case when role is null then null else theirs end,
    'big_word', case when outcome is not null then d.big_word end,
    'winner', winner,
    'rematch', case when role is not null then (select r.id from public.duels r where r.rematch_of = d.id) end
  );
end;
$$;

-- A rematch of a decided (or expired) duel: the same two players and a new word. The second player to ask gets the
-- same rematch. Returns its id.
create function public.rematch_duel(p_duel uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  d public.duels;
  existing uuid;
  word text;
  made uuid;
begin
  select * into d from public.duels where id = p_duel for update;
  if d.id is null or me is null or d.opponent is null or me not in (d.creator, d.opponent) then
    raise exception 'not your duel' using errcode = '42501';
  end if;
  select id into existing from public.duels where rematch_of = d.id;
  if existing is not null then
    return existing;
  end if;
  if public.duel_outcome(d) is null and now() <= public.duel_deadline(d) then
    raise exception 'duel not over yet' using errcode = 'P0001';
  end if;
  if (select count(*) from public.duels where creator = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too many duels today' using errcode = 'P0001';
  end if;
  select w.word into word from public.words w where w.is_big and w.word <> d.big_word order by random() limit 1;
  insert into public.duels (creator, opponent, joined_at, big_word, rematch_of)
  values (me, case when me = d.creator then d.opponent else d.creator end, now(), coalesce(word, d.big_word), d.id)
  returning id into made;
  return made;
end;
$$;

revoke execute on function public.rematch_duel(uuid) from public, anon;
grant execute on function public.rematch_duel(uuid) to authenticated;

/*
  The caller's duel record: { won, lost, drawn, recent: [{ id, at, opponent: { name, avatar } or null,
  status: 'open' | 'ready' | 'done' | 'expired', outcome: 'won' | 'lost' | 'draw' | null, mine, theirs }] } with the
  10 most recent duels; scores (mine, theirs) only once decided.
*/
create function public.my_duel_record()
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

revoke execute on function public.my_duel_record() from public, anon;
grant execute on function public.my_duel_record() to authenticated;

select private.record_migration('20261216170000_duel_results');
