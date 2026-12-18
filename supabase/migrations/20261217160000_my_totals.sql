-- The profile's totals and records, counted in the database over every result (the app only loads the latest 500 rows,
-- so a heavy player's totals and old records were cut off). Run once in the SQL Editor.
create function public.my_totals()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'rounds', (select count(*) from public.word_builder_rounds where user_id = auth.uid()),
    'tests', (select count(*) from public.typing_tests where user_id = auth.uid()),
    'words_found', (select coalesce(sum(words_found), 0) from public.word_builder_rounds where user_id = auth.uid()),
    'best_words', coalesce((
      select jsonb_agg(jsonb_build_object('minutes', duration_minutes, 'words', best) order by duration_minutes desc)
      from (
        select duration_minutes, max(words_found) as best
        from public.word_builder_rounds where user_id = auth.uid() group by duration_minutes
      ) b
    ), '[]'::jsonb),
    'best_wpm', coalesce((
      select jsonb_agg(jsonb_build_object('seconds', duration_s, 'wpm', best) order by duration_s desc)
      from (
        select duration_s, max(wpm) as best
        from public.typing_tests where user_id = auth.uid() group by duration_s
      ) b
    ), '[]'::jsonb)
  );
$$;

revoke execute on function public.my_totals() from public, anon;
grant execute on function public.my_totals() to authenticated;

select private.record_migration('20261217160000_my_totals');
