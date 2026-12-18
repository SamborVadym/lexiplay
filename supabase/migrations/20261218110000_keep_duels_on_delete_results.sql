-- "Delete my results" no longer touches duels, like deleting an account (20261217180000): the turns of a duel you
-- played stay for your opponent, with the score and words, and the duel stays in your own duel list. Only the
-- turns that are not part of a duel (daily attempts, traps and quiz runs, rounds, tests) are removed.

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
  delete from public.grammar_seen where user_id = me;
  delete from public.grammar_runs where user_id = me;
  delete from public.traps_runs where user_id = me;
  delete from public.league_history where user_id = me;
  delete from public.league_members where user_id = me;
  delete from public.collected_words where user_id = me;
  delete from public.challenge_sessions where user_id = me and duel_id is null;
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
end;
$$;

select private.record_migration('20261218110000_keep_duels_on_delete_results');
