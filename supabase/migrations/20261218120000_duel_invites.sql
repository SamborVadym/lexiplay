-- Inviting a player to a duel by nickname, on top of the link: the creator of a duel that nobody has joined yet picks
-- another player by nickname; the duel then shows in that player's duel list ("X invited you"), and only they can join
-- it (the link of an invited duel is reserved for them). Nothing but the public nickname and photo of players who show on
-- leaderboards is ever found or returned; searches and invitations are rate limited. A player who deletes their account
-- just drops out of the invitation (the duel becomes an ordinary open one, or goes with its creator).

alter table public.duels add column invited uuid references public.profiles (id) on delete set null;
alter table public.duels add constraint duels_invited_not_creator check (invited is null or invited <> creator);

-- One open invitation from a creator to a player at a time; at most 10 waiting for one player (checked in the function).
create unique index duels_one_open_invite on public.duels (creator, invited) where invited is not null and joined_at is null;
create index duels_invited on public.duels (invited) where invited is not null and joined_at is null;

-- A record of searches and invitations, only to rate limit them. Nobody reads it through the API.
create table public.player_lookups (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('search', 'invite')),
  at timestamptz not null default now()
);
create index player_lookups_user on public.player_lookups (user_id, kind, at desc);
alter table public.player_lookups enable row level security;
revoke all on public.player_lookups from anon, authenticated;

-- Players whose nickname starts with the text (3 to 20 characters), for the "invite by nickname" box. Only players who
-- have a nickname and show on leaderboards are found, never the caller; at most 5, each with nickname and photo only.
-- Reply: { limited: true } after 30 searches in a minute, else { limited: false, players: [{ name, avatar }] }.
create function public.find_players(p_query text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  q text := lower(btrim(coalesce(p_query, '')));
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if char_length(q) < 3 or char_length(q) > 20 then
    return jsonb_build_object('limited', false, 'players', '[]'::jsonb);
  end if;
  delete from public.player_lookups where user_id = me and at < now() - interval '1 day';
  if (select count(*) from public.player_lookups where user_id = me and kind = 'search' and at > now() - interval '1 minute') >= 30 then
    return jsonb_build_object('limited', true, 'players', '[]'::jsonb);
  end if;
  insert into public.player_lookups (user_id, kind) values (me, 'search');
  return jsonb_build_object('limited', false, 'players', coalesce((
    select jsonb_agg(jsonb_build_object('name', f.nickname, 'avatar', f.avatar_path) order by lower(f.nickname))
    from (
      select p.nickname, p.avatar_path
      from public.profiles p
      where p.nickname is not null and p.show_on_leaderboards and p.id <> me
        and lower(p.nickname) like replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%'
      order by lower(p.nickname)
      limit 5
    ) f
  ), '[]'::jsonb));
end;
$$;

revoke execute on function public.find_players(text) from public, anon;
grant execute on function public.find_players(text) to authenticated;

-- Invites the player with this exact nickname (any letter case) to the caller's open duel; inviting someone else
-- replaces the earlier invitation. At most 20 attempts a day, found or not.
-- Reply: { ok: true, invited: { name, avatar } } or { ok: false, reason } with reason: 'closed' (not your open duel),
-- 'limit' (too many today), 'notFound' (no such player, yourself, or someone hidden), 'already' (you already have
-- an open duel invited to them), 'busy' (they have 10 invitations waiting).
create function public.invite_to_duel(p_duel uuid, p_nickname text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  d public.duels;
  target uuid;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into d from public.duels where id = p_duel and creator = me for update;
  if d.id is null or d.joined_at is not null or d.created_at <= now() - interval '7 days' then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;
  delete from public.player_lookups where user_id = me and at < now() - interval '1 day';
  if (select count(*) from public.player_lookups where user_id = me and kind = 'invite') >= 20 then
    return jsonb_build_object('ok', false, 'reason', 'limit');
  end if;
  insert into public.player_lookups (user_id, kind) values (me, 'invite');
  select p.id into target from public.profiles p
  where lower(p.nickname) = lower(btrim(coalesce(p_nickname, ''))) and p.show_on_leaderboards and p.id <> me;
  if target is null then
    return jsonb_build_object('ok', false, 'reason', 'notFound');
  end if;
  if d.invited is distinct from target then
    if exists (select 1 from public.duels o where o.creator = me and o.invited = target and o.joined_at is null) then
      return jsonb_build_object('ok', false, 'reason', 'already');
    end if;
    if (select count(*) from public.duels o where o.invited = target and o.joined_at is null and o.created_at > now() - interval '7 days') >= 10 then
      return jsonb_build_object('ok', false, 'reason', 'busy');
    end if;
    update public.duels set invited = target where id = d.id;
  end if;
  return jsonb_build_object('ok', true, 'invited', public.public_name(target));
end;
$$;

revoke execute on function public.invite_to_duel(uuid, text) from public, anon;
grant execute on function public.invite_to_duel(uuid, text) to authenticated;

-- get_duel (as in 20261217180000) also says whom the creator invited, and that a duel is reserved for someone else.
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
    'rematch', case when role is not null then (select r.id from public.duels r where r.rematch_of = d.id) end,
    -- Whom the creator invited: only the creator sees who.
    'invited', case when role = 'creator' and d.joined_at is null and d.invited is not null then public.public_name(d.invited) end,
    -- A signed-in player who is neither the creator nor the invited one can't join an invited duel.
    'reserved', d.joined_at is null and d.invited is not null and me is not null and me <> d.creator and me <> d.invited
  );
end;
$$;

-- Opening the link signed in joins the duel, unless it is reserved for another player.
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
  where id = p_duel and joined_at is null and creator <> me and created_at > now() - interval '7 days'
    and (invited is null or invited = me);
  return public.get_duel(p_duel);
end;
$$;

-- my_duels (as in 20261217180000) also lists the open duels others invited the caller to (status 'invited', for 7 days)
-- and says whom the caller invited. They count as waiting and as the caller's move.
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
        or (d.invited = me and d.joined_at is null and d.created_at > now() - interval '7 days')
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
          when (j.duel).joined_at is null then case when j.role = 'opponent' then 'invited' else 'open' end
          else 'ready'
        end as status
      from judged j
    ),
    filtered as (
      select * from listed l
      where p_filter = 'all'
        or (p_filter = 'waiting' and l.status in ('open', 'ready', 'invited'))
        or (p_filter = 'finished' and l.status = 'done')
    )
    select jsonb_build_object(
      'won', (select count(*) from listed where result = 'won'),
      'lost', (select count(*) from listed where result = 'lost'),
      'drawn', (select count(*) from listed where result = 'draw'),
      'your_move', (select count(*) from listed where status in ('open', 'ready', 'invited') and coalesce(my_side ->> 'turn', '') <> 'done'),
      'total', (select count(*) from filtered),
      'items', coalesce((
        select jsonb_agg(item order by at desc) from (
          select f.at, jsonb_build_object(
            'id', (f.duel).id,
            'at', f.at,
            'opponent', public.duel_player(f.duel, case when f.role = 'creator' then 'opponent' else 'creator' end),
            'invited', case when f.role = 'creator' and (f.duel).joined_at is null and (f.duel).invited is not null then public.public_name((f.duel).invited) end,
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

select private.record_migration('20261218120000_duel_invites');
