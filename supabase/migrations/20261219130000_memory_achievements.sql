-- Memory Match achievements (Vadym, 2026-12-19): finishing boards, a clean board, a fast board and a duel win unlock card
-- backs. Nothing new is stored: memory_progress works the counts out from the player's own runs and duels whenever it is
-- read, so deleting results takes the backs away with them. Which back the player picked is a preference
-- (profiles.preferences.memoryBack), checked in the browser against these counts.

/*
  The signed-in player's Memory Match progress: { boards (finished boards, duel turns included), clean (finished with
  no wrong pair), fastest_ms (the fastest board at a person's pace, or null), duel_wins }. Null when signed out.
*/
create function public.memory_progress()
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
    return null;
  end if;
  return jsonb_build_object(
    'boards', (select count(*) from public.memory_runs r where r.user_id = me and r.finished_at is not null),
    'clean', (select count(*) from public.memory_runs r where r.user_id = me and r.finished_at is not null and r.wrong = 0),
    'fastest_ms', (select min(r.ms) from public.memory_runs r where r.user_id = me and r.paced),
    'duel_wins', (select count(*) from public.memory_duels d
      where me in (d.creator, d.opponent) and public.get_memory_duel(d.id) ->> 'winner' = 'me')
  );
end;
$$;

revoke execute on function public.memory_progress() from public;
grant execute on function public.memory_progress() to authenticated;

select private.record_migration('20261219130000_memory_achievements');
