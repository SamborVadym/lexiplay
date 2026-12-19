-- The profile's streak, daily goal and 12-week activity grid, counted in the database. The app only loads the latest
-- 500 rounds and 500 tests, so a heavy player's older days came out empty and a long streak was cut. This returns the
-- number of Word Builder rounds and typing tests played on each of the player's own days over the last 400 days (a
-- day is the player's local calendar day, so the app passes its time zone). Run once in the SQL Editor.
create function public.my_activity(p_tz text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_tz is null or not exists (select 1 from pg_catalog.pg_timezone_names where name = p_tz) then
    raise exception 'unknown time zone' using errcode = '22023';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('day', d.day, 'count', d.n) order by d.day)
    from (
      select a.day, sum(a.n)::int as n
      from (
        select (r.played_at at time zone p_tz)::date as day, 1 as n
        from public.word_builder_rounds r
        where r.user_id = auth.uid() and r.played_at >= now() - interval '400 days'
        union all
        select (t.played_at at time zone p_tz)::date, 1
        from public.typing_tests t
        where t.user_id = auth.uid() and t.played_at >= now() - interval '400 days'
      ) a
      group by a.day
    ) d
  ), '[]'::jsonb);
end;
$$;

revoke execute on function public.my_activity(text) from public, anon;
grant execute on function public.my_activity(text) to authenticated;

select private.record_migration('20261219200000_my_activity');
