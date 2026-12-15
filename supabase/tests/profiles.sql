-- Cases for the profile migrations, run by `npm run test:sql` (see scripts/test-sql.mjs).

-- case: a new account gets a profile, with the role from sign-up only if it is allowed
insert into auth.users (id, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', '{"role":"teacher"}'),
  ('22222222-2222-2222-2222-222222222222', '{"role":"admin"}');
select role from public.profiles order by id
-- case: FAIL a player makes themselves admin
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set role = 'admin'
-- case: a player sees only their own profile
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
select count(*) from public.profiles
-- case: FAIL a player changes the id of their profile
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
set local role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111', true);
update public.profiles set id = '33333333-3333-3333-3333-333333333333'
