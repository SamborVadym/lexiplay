-- What the privacy page promises: delete your results, and delete your account with everything in it.
-- (Downloading your data needs nothing new: every table already lets people read their own rows.)
-- Both work only on the caller's own rows (auth.uid()), never on anyone else's.

-- Deletes the caller's Word Builder rounds and Typing Speed Tests. Results can't be deleted one by one (they are
-- immutable, so leaderboards can be trusted); this is the one way to remove them, and it removes them all.
create function public.delete_my_results()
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
  delete from public.word_builder_rounds where user_id = me;
  delete from public.typing_tests where user_id = me;
end;
$$;

revoke execute on function public.delete_my_results() from public, anon;
grant execute on function public.delete_my_results() to authenticated;

-- Deletes the caller's account. Deleting the auth user removes the profile, and through it (on delete cascade) the
-- results, saved words and question reports. The photo files are removed by the app first (storage files can only be
-- removed through the storage API).
create function public.delete_my_account()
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
  delete from auth.users where id = me;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

select private.record_migration('20261216110000_account_data');
