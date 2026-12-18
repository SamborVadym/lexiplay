-- Duels show the other player by nickname, else by first name (the privacy page says duel players see each other's
-- name). Before, a player without a nickname who hadn't made their first name public showed as "a friend" even when
-- signed in. Leaderboards, leagues and player search still use public_name (nickname, or first name only by choice).

-- A duel player's name and photo: nickname, else first name. Internal.
create function public.duel_name(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('name', coalesce(p.nickname, p.first_name), 'avatar', p.avatar_path)
  from public.profiles p where p.id = p_user;
$$;

revoke execute on function public.duel_name(uuid) from public, anon, authenticated;

-- As in 20261217180000, with duel_name instead of public_name.
create or replace function public.duel_player(d public.duels, p_side text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_side = 'creator' and d.creator is not null then public.duel_name(d.creator)
    when p_side = 'opponent' and d.opponent is not null then public.duel_name(d.opponent)
    when p_side = 'creator' or d.joined_at is not null then jsonb_build_object('name', null, 'avatar', null, 'deleted', true)
  end;
$$;

revoke execute on function public.duel_player(public.duels, text) from public, anon, authenticated;

select private.record_migration('20261218143000_duel_names');
