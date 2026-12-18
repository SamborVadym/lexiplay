-- Duels survive the deletion of a player. When someone deletes their account, the duels they played stay for the
-- other player, with the leaver shown as "deleted player": the other player keeps the result, the score and the words
-- of both turns. What goes with the account is the leaver's own data (profile, rounds, saved words, daily attempts).
-- A duel with nobody left to see it (never joined, or the other player deleted too) is removed.

-- The two players of a duel may be gone (null). `joined_at` now tells that a duel had two players.
alter table public.duels alter column creator drop not null;
alter table public.duels drop constraint duels_creator_fkey, drop constraint duels_opponent_fkey;
alter table public.duels
  add constraint duels_creator_fkey foreign key (creator) references public.profiles (id) on delete set null,
  add constraint duels_opponent_fkey foreign key (opponent) references public.profiles (id) on delete set null;

-- Replaces "(opponent is null) = (joined_at is null)": an opponent only exists once joined, but a joined duel may have
-- lost its opponent.
do $$
declare
  found record;
begin
  for found in
    select conname from pg_constraint
    where conrelid = 'public.duels'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%joined_at IS NULL%'
  loop
    execute format('alter table public.duels drop constraint %I', found.conname);
  end loop;
end;
$$;
alter table public.duels add constraint duels_opponent_joined check (opponent is null or joined_at is not null);

-- The turns of a duel keep their words when their player is gone.
alter table public.challenge_sessions alter column user_id drop not null;
alter table public.challenge_sessions drop constraint challenge_sessions_user_id_fkey;
alter table public.challenge_sessions
  add constraint challenge_sessions_user_id_fkey foreign key (user_id) references public.profiles (id) on delete set null;

-- Before a profile goes: its daily attempts go with it (only duel turns are kept), and duels that nobody else could
-- see any more are removed (with their turns).
create function public.forget_player()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.challenge_sessions where user_id = old.id and duel_id is null;
  delete from public.duels
  where (creator = old.id and (joined_at is null or opponent is null)) or (opponent = old.id and creator is null);
  return old;
end;
$$;

revoke execute on function public.forget_player() from public, anon, authenticated;

create trigger forget_player before delete on public.profiles
  for each row execute function public.forget_player();

-- One player of a duel as { name, avatar } (like public_name), or { name: null, avatar: null, deleted: true } when
-- that player deleted their account, or null when nobody has joined that side yet. p_side: 'creator' or 'opponent'.
create function public.duel_player(d public.duels, p_side text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_side = 'creator' and d.creator is not null then public.public_name(d.creator)
    when p_side = 'opponent' and d.opponent is not null then public.public_name(d.opponent)
    when p_side = 'creator' or d.joined_at is not null then jsonb_build_object('name', null, 'avatar', null, 'deleted', true)
  end;
$$;

revoke execute on function public.duel_player(public.duels, text) from public, anon, authenticated;

create or replace function public.duel_outcome(d public.duels)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  a jsonb := public.duel_side(d.creator_session);
  b jsonb := case when d.joined_at is null then jsonb_build_object('turn', 'none') else public.duel_side(d.opponent_session) end;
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
  if now() > public.duel_deadline(d) and d.joined_at is not null and a ->> 'turn' <> 'playing' and b ->> 'turn' <> 'playing' then
    if a_done then return 'creator'; end if;
    if b_done then return 'opponent'; end if;
  end if;
  return null;
end;
$$;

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
  b := case when d.joined_at is null then jsonb_build_object('turn', 'none') else public.duel_side(d.opponent_session) end;
  outcome := public.duel_outcome(d);
  status := case
    when outcome is not null then 'done'
    when now() > public.duel_deadline(d) then 'expired'
    when d.joined_at is null then 'open'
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
    'creator', public.duel_player(d, 'creator'),
    'opponent', public.duel_player(d, 'opponent'),
    'mine', mine,
    'theirs', case when role is null then null else theirs end,
    'big_word', case when outcome is not null then d.big_word end,
    'winner', winner,
    'rematch', case when role is not null then (select r.id from public.duels r where r.rematch_of = d.id) end
  );
end;
$$;

create or replace function public.join_duel(p_duel uuid)
returns jsonb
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
  update public.duels set opponent = me, joined_at = now()
  where id = p_duel and joined_at is null and creator <> me and created_at > now() - interval '7 days';
  return public.get_duel(p_duel);
end;
$$;

create or replace function public.cancel_duel(p_duel uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from public.duels where id = p_duel and creator = auth.uid() and joined_at is null;
  if not found then
    raise exception 'cannot cancel this duel' using errcode = '22023';
  end if;
end;
$$;

create or replace function public.rematch_duel(p_duel uuid)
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
  if d.id is null or me is null or d.opponent is null or d.creator is null or me not in (d.creator, d.opponent) then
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
          'opponent', public.duel_player(j.duel, case when j.role = 'creator' then 'opponent' else 'creator' end),
          'status', case
            when j.result is not null then 'done'
            when now() > public.duel_deadline(j.duel) then 'expired'
            when (j.duel).joined_at is null then 'open'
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

create or replace function public.my_duels(p_filter text default 'all', p_limit int default 20, p_offset int default 0)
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
          when (j.duel).joined_at is null then 'open'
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
            'opponent', public.duel_player(f.duel, case when f.role = 'creator' then 'opponent' else 'creator' end),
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

select private.record_migration('20261217180000_keep_duels_after_deletion');
