-- Trigger functions are never called through the API. Postgres lets everyone run a new function, and Supabase exposes
-- public functions as RPC, so take that away (found by `npm run check:rls`). Triggers keep working: Postgres checks
-- the right to run a trigger function when the trigger is created, not each time it fires.
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

select private.record_migration('20261217170000_revoke_trigger_functions');
